// The files under `<site>/.darjeeling/`, read and written the same way by the dev server and the
// `darjeeling-comments` CLI. Two files, two owners: only the dev server writes `comments.json`, and only
// agents (through the CLI) write `comments-agent.json`, plus `comments-agent-read.json`, the version of
// each comment `list` last showed them. The dev server also writes `server.json` while it runs, so the
// CLI can tell whether a change it made will reach a browser live.
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
export const COMMENTS_FILE = 'comments.json';
export const AGENT_FILE = 'comments-agent.json';
export const READ_FILE = 'comments-agent-read.json';
export const SERVER_FILE = 'server.json';
/** A file the CLI must not act on: one that exists but doesn't parse, or a lock it can't get. */
export class StoreError extends Error {
}
export async function readJson(file, fallback) {
    try {
        return JSON.parse(await readFile(file, 'utf8'));
    }
    catch {
        return fallback;
    }
}
/** Writes through a temporary file and a rename, so a reader never sees half a file. */
export async function writeAtomic(file, data) {
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
    await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    await rename(tmp, file);
}
/**
 * `file` parsed, or `fallback` when it doesn't exist. With `strict`, a file that exists but doesn't
 * parse throws rather than reading as empty: the CLI prunes the agent's entries against what it reads,
 * so an unreadable `comments.json` would otherwise wipe every one of them.
 */
async function readStore(file, fallback, strict) {
    let text;
    try {
        text = await readFile(file, 'utf8');
    }
    catch {
        return fallback;
    }
    try {
        return JSON.parse(text);
    }
    catch (error) {
        if (strict)
            throw new StoreError(`${file} doesn't parse (${error.message}); fix or delete it`);
        return fallback;
    }
}
export async function readComments(dir, { strict = false } = {}) {
    const file = path.join(dir, COMMENTS_FILE);
    const raw = await readStore(file, { version: 1, comments: [] }, strict);
    if (Array.isArray(raw))
        return raw;
    if (raw && typeof raw === 'object' && Array.isArray(raw.comments))
        return raw.comments;
    if (strict)
        throw new StoreError(`${file} holds no comments list; fix or delete it`);
    return [];
}
async function readRecord(file, strict) {
    const raw = await readStore(file, {}, strict);
    if (raw && typeof raw === 'object' && !Array.isArray(raw))
        return raw;
    if (strict)
        throw new StoreError(`${file} isn't an object; fix or delete it`);
    return {};
}
export const readAgent = (dir, { strict = false } = {}) => readRecord(path.join(dir, AGENT_FILE), strict);
/** The `updatedAt` of each comment as `list` last showed it to an agent. */
export const readReceipts = (dir, { strict = false } = {}) => readRecord(path.join(dir, READ_FILE), strict);
/** The size and modification time of `file`, which change whenever it is written. */
export async function fileSignature(file) {
    try {
        const info = await stat(file);
        return `${info.mtimeMs}:${info.size}`;
    }
    catch {
        return '0:0';
    }
}
const LOCK_STALE_MS = 10_000;
const LOCK_WAIT_MS = 10_000;
/**
 * Runs `fn` holding `<file>.lock`, so agents running the CLI side by side (one `resolve` per comment,
 * in parallel) never lose each other's writes to `file`. The lock is a directory holding its owner's
 * token. One older than 10 seconds belonged to a process that died holding it: it is renamed away (only
 * one taker can win the rename) and checked to be the lock that was judged stale, and the holder only
 * ever removes a lock that still holds its own token.
 */
export async function withLock(file, fn) {
    const lock = `${file}.lock`;
    const token = `${process.pid}.${randomBytes(6).toString('hex')}`;
    const owner = (dir) => readFile(path.join(dir, 'owner'), 'utf8').catch(() => '');
    const started = Date.now();
    for (;;) {
        try {
            await mkdir(lock);
            await writeFile(path.join(lock, 'owner'), token);
            break;
        }
        catch (error) {
            if (error.code !== 'EEXIST')
                throw error;
        }
        const info = await stat(lock).catch(() => null);
        if (info && Date.now() - info.mtimeMs > LOCK_STALE_MS) {
            const stale = await owner(lock);
            const away = `${lock}.${token}.stale`;
            if (await rename(lock, away).then(() => true, () => false)) {
                // Taken from under a live holder that beat this process to the takeover: put it back.
                if ((await owner(away)) !== stale)
                    await rename(away, lock).catch(() => { });
                await rm(away, { recursive: true, force: true });
            }
            continue;
        }
        if (Date.now() - started > LOCK_WAIT_MS)
            throw new StoreError(`${lock} is still held after ${LOCK_WAIT_MS / 1000}s; another darjeeling-comments may be stuck`);
        await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 30));
    }
    try {
        return await fn();
    }
    finally {
        if ((await owner(lock)) === token)
            await rm(lock, { recursive: true, force: true });
    }
}
/** The dev server serving this `.darjeeling/`, if one is running. */
export async function runningServer(dir) {
    const record = await readJson(path.join(dir, SERVER_FILE), null);
    if (!record || typeof record.pid !== 'number' || typeof record.origin !== 'string')
        return null;
    try {
        process.kill(record.pid, 0);
    }
    catch (error) {
        // EPERM: alive, but another user's process.
        if (error.code !== 'EPERM')
            return null;
    }
    return { pid: record.pid, origin: record.origin };
}
