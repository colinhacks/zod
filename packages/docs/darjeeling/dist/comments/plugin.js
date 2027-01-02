// Dev-only Vite plugin for inline prose comments: serves `/__darjeeling/comments` under strict
// localhost security, persists user comments in `.darjeeling/comments.json`, and polls
// `.darjeeling/comments-agent.json` for agent resolutions and clears, applying the clears to
// `comments.json` and pushing both live over Vite's WebSocket.
// `apply: 'serve'` ensures it is completely absent from `vite build` and `vite preview`.
import { randomBytes } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { stripBase } from "../router/match.js";
import { commentState, normalizePathname } from "./state.js";
import { AGENT_FILE, COMMENTS_FILE, SERVER_FILE, fileSignature, readAgent, readComments, writeAtomic } from "./store.js";
const ENDPOINT = '/__darjeeling/comments';
const MAX_BODY = 1_048_576; // 1 MB
const POLL_MS = 500;
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
function readBody(req, limit) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > limit) {
                reject(Object.assign(new Error('Request body too large'), { status: 413 }));
                req.destroy();
            }
            else {
                chunks.push(chunk);
            }
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}
function sendJson(res, status, value) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(value));
}
function allowedHostsFor(server, config) {
    const addr = server.httpServer?.address();
    const port = typeof addr === 'object' && addr ? addr.port : (config.server.port ?? 5173);
    const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`]);
    if (port === 80) {
        hosts.add('localhost');
        hosts.add('127.0.0.1');
        hosts.add('[::1]');
    }
    return hosts;
}
function parseQuote(value) {
    if (!value || typeof value !== 'object')
        return null;
    const q = value;
    if (typeof q.exact !== 'string' || !q.exact.trim())
        return null;
    return {
        exact: q.exact,
        prefix: typeof q.prefix === 'string' ? q.prefix : '',
        suffix: typeof q.suffix === 'string' ? q.suffix : '',
    };
}
function parseSource(value) {
    if (!value || typeof value !== 'object')
        return undefined;
    const s = value;
    if (typeof s.file !== 'string' || !s.file.trim())
        return undefined;
    if (typeof s.startLine !== 'number' || !Number.isInteger(s.startLine) || s.startLine < 1)
        return undefined;
    if (typeof s.endLine !== 'number' || !Number.isInteger(s.endLine) || s.endLine < s.startLine)
        return undefined;
    return { file: s.file.trim(), startLine: s.startLine, endLine: s.endLine };
}
function matchRoute(rawUrl, base) {
    const pathname = new URL(rawUrl, 'http://localhost').pathname;
    const candidates = [pathname];
    const stripped = stripBase(pathname, base);
    if (stripped && stripped !== pathname)
        candidates.push(stripped);
    for (const candidate of candidates) {
        if (candidate === ENDPOINT || candidate === `${ENDPOINT}/`)
            return { matched: true };
        if (candidate.startsWith(`${ENDPOINT}/`)) {
            const rest = candidate.slice(ENDPOINT.length + 1);
            if (rest && !rest.includes('/'))
                return { matched: true, id: decodeURIComponent(rest) };
        }
    }
    return { matched: false };
}
/** Vite dev plugin serving `/__darjeeling/comments` and syncing `.darjeeling/comments-agent.json`. */
export function commentsPlugin() {
    let config;
    let root = process.cwd();
    return {
        name: 'darjeeling:comments',
        apply: 'serve',
        config(user) {
            const prev = user.server?.watch?.ignored;
            const list = Array.isArray(prev) ? prev : prev ? [prev] : [];
            return {
                server: {
                    watch: {
                        ignored: [...list, '**/.darjeeling/**'],
                    },
                },
            };
        },
        configResolved(resolved) {
            config = resolved;
            root = resolved.root;
        },
        configureServer(server) {
            const storeDir = path.join(root, '.darjeeling');
            const commentsFile = path.join(storeDir, COMMENTS_FILE);
            const agentFile = path.join(storeDir, AGENT_FILE);
            const serverFile = path.join(storeDir, SERVER_FILE);
            // Serialize mutations to `.darjeeling/comments.json` so concurrent writes never race.
            let writeQueue = Promise.resolve();
            const mutate = (fn) => {
                const next = writeQueue.then(fn, fn);
                writeQueue = next.then(() => undefined, () => undefined);
                return next;
            };
            // Both files as the browser should see them. A comment the agent cleared (`darjeeling-comments
            // clear`) is deleted from `comments.json` here, by the file's owner, and an agent entry whose
            // comment is gone is left out (the CLI prunes it from its own file).
            const snapshot = () => mutate(async () => {
                const [comments, agent] = await Promise.all([readComments(storeDir), readAgent(storeDir)]);
                const kept = comments.filter((c) => commentState(c, agent[c.id]) !== 'cleared');
                if (kept.length !== comments.length)
                    await writeAtomic(commentsFile, { version: 1, comments: kept });
                return { comments: kept, agent: Object.fromEntries(kept.filter((c) => agent[c.id]).map((c) => [c.id, agent[c.id]])) };
            });
            const broadcast = async () => {
                const payload = await snapshot();
                server.ws.send('darjeeling:comments-update', payload);
            };
            // Poll `.darjeeling/comments-agent.json` mtime/size every 500ms, whether or not a browser is
            // connected, so an agent's clear reaches `comments.json` while the CLI waits for it. Polling
            // avoids the blind spots of macOS's `fs.watch` in a user's Documents folder.
            let lastAgentSig = null;
            let polling = false;
            const poll = setInterval(async () => {
                if (polling)
                    return;
                polling = true;
                try {
                    const sig = await fileSignature(agentFile);
                    if (sig === lastAgentSig)
                        return;
                    lastAgentSig = sig;
                    await broadcast();
                }
                catch {
                    // Ignore a file caught mid-write; the next tick reads it whole.
                }
                finally {
                    polling = false;
                }
            }, POLL_MS);
            poll.unref();
            // `server.json` tells the CLI a dev server is applying its changes, and where.
            let record = null;
            server.httpServer?.once('listening', () => {
                const addr = server.httpServer?.address();
                if (!addr || typeof addr !== 'object')
                    return;
                record = { pid: process.pid, origin: `http://localhost:${addr.port}` };
                void writeAtomic(serverFile, record).catch(() => { });
            });
            // Synchronously, since Vite exits as soon as the server has closed.
            server.httpServer?.once('close', () => {
                clearInterval(poll);
                if (!record)
                    return;
                try {
                    const current = JSON.parse(readFileSync(serverFile, 'utf8'));
                    if (current.pid === record.pid && current.origin === record.origin)
                        rmSync(serverFile, { force: true });
                }
                catch {
                    // Already gone, or replaced by another dev server's.
                }
            });
            server.middlewares.use(async (req, res, next) => {
                const url = req.originalUrl ?? req.url ?? '/';
                const route = matchRoute(url, config.base);
                if (!route.matched)
                    return next();
                try {
                    const remote = req.socket.remoteAddress ?? '';
                    if (!LOOPBACK.has(remote))
                        return sendJson(res, 403, { error: 'loopback only' });
                    const hosts = allowedHostsFor(server, config);
                    const host = (req.headers.host ?? '').toLowerCase();
                    if (!hosts.has(host))
                        return sendJson(res, 403, { error: 'host not allowed' });
                    const method = (req.method ?? 'GET').toUpperCase();
                    const isWrite = method === 'POST' || method === 'PATCH' || method === 'DELETE';
                    if (isWrite) {
                        const origin = (req.headers.origin ?? '').toLowerCase();
                        const allowedOrigins = new Set([...hosts].map((h) => `http://${h}`));
                        if (!origin || !allowedOrigins.has(origin))
                            return sendJson(res, 403, { error: 'origin not allowed' });
                        const contentType = (req.headers['content-type'] ?? '').toLowerCase();
                        if (!contentType.startsWith('application/json'))
                            return sendJson(res, 415, { error: 'application/json required' });
                    }
                    if (method === 'GET' && !route.id) {
                        return sendJson(res, 200, await snapshot());
                    }
                    if (method === 'POST' && !route.id) {
                        const raw = (await readBody(req, MAX_BODY)).toString('utf8');
                        let parsed;
                        try {
                            parsed = JSON.parse(raw);
                        }
                        catch {
                            return sendJson(res, 400, { error: 'invalid json' });
                        }
                        const body = typeof parsed.body === 'string' ? parsed.body.trim() : '';
                        const pathname = typeof parsed.pathname === 'string' ? normalizePathname(parsed.pathname) : '';
                        const quote = parseQuote(parsed.quote);
                        if (!body || !pathname || !quote)
                            return sendJson(res, 400, { error: 'pathname, body, and quote.exact are required' });
                        const headingId = typeof parsed.headingId === 'string' && parsed.headingId.trim() ? parsed.headingId.trim() : undefined;
                        const source = parseSource(parsed.source);
                        const created = await mutate(async () => {
                            const comments = await readComments(storeDir);
                            let id = `c_${randomBytes(4).toString('hex')}`;
                            while (comments.some((c) => c.id === id))
                                id = `c_${randomBytes(4).toString('hex')}`;
                            const now = new Date().toISOString();
                            const comment = {
                                id,
                                pathname,
                                body,
                                quote,
                                ...(headingId ? { headingId } : {}),
                                ...(source ? { source } : {}),
                                resolved: false,
                                createdAt: now,
                                updatedAt: now,
                            };
                            comments.push(comment);
                            await writeAtomic(commentsFile, { version: 1, comments });
                            return comment;
                        });
                        void broadcast().catch(() => { });
                        return sendJson(res, 201, { comment: created });
                    }
                    if (method === 'PATCH' && route.id) {
                        const raw = (await readBody(req, MAX_BODY)).toString('utf8');
                        let parsed;
                        try {
                            parsed = JSON.parse(raw);
                        }
                        catch {
                            return sendJson(res, 400, { error: 'invalid json' });
                        }
                        const updated = await mutate(async () => {
                            const comments = await readComments(storeDir);
                            const target = comments.find((c) => c.id === route.id);
                            if (!target)
                                return null;
                            if (typeof parsed.body === 'string') {
                                const nextBody = parsed.body.trim();
                                if (!nextBody)
                                    throw Object.assign(new Error('comment body cannot be empty'), { status: 400 });
                                target.body = nextBody;
                            }
                            if (typeof parsed.resolved === 'boolean')
                                target.resolved = parsed.resolved;
                            target.updatedAt = new Date().toISOString();
                            await writeAtomic(commentsFile, { version: 1, comments });
                            return target;
                        });
                        if (!updated)
                            return sendJson(res, 404, { error: 'comment not found' });
                        void broadcast().catch(() => { });
                        return sendJson(res, 200, { comment: updated });
                    }
                    if (method === 'DELETE' && route.id) {
                        // Drain any optional body within the 1 MB cap.
                        await readBody(req, MAX_BODY);
                        const removed = await mutate(async () => {
                            const comments = await readComments(storeDir);
                            const index = comments.findIndex((c) => c.id === route.id);
                            if (index === -1)
                                return false;
                            comments.splice(index, 1);
                            await writeAtomic(commentsFile, { version: 1, comments });
                            return true;
                        });
                        if (!removed)
                            return sendJson(res, 404, { error: 'comment not found' });
                        void broadcast().catch(() => { });
                        return sendJson(res, 200, { ok: true, id: route.id });
                    }
                    return sendJson(res, 405, { error: 'method not allowed' });
                }
                catch (error) {
                    const status = typeof error?.status === 'number' ? error.status : 500;
                    return sendJson(res, status, { error: error instanceof Error ? error.message : String(error) });
                }
            });
        },
    };
}
