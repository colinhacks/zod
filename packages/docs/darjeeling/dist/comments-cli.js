#!/usr/bin/env node
// Reads and answers Darjeeling's dev-mode inline comments in `.darjeeling/`.
//
//   darjeeling-comments list [--open] [--path /blog/foo] [--json] [--dir <path>]
//   darjeeling-comments resolve <id>... [--note "..."] [--status addressed|wontfix] [--dir <path>]
//   darjeeling-comments reopen <id>... [--dir <path>]
//   darjeeling-comments clear [<id>...] [--dir <path>]
//
// Two files, two owners: the browser (through the dev server) owns `.darjeeling/comments.json`, and this
// CLI writes only `.darjeeling/comments-agent.json` (and `comments-agent-read.json`, the version of each
// comment `list` last showed). Clearing a comment records the clear there; the dev server, polling that
// file, deletes the comment from `comments.json` and takes it off the page live, or does so when it next
// starts.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { agentCanClear, commentState, currentResolution, formatForAgent, normalizePathname } from "./comments/state.js";
import { AGENT_FILE, COMMENTS_FILE, READ_FILE, StoreError, readAgent, readComments, readReceipts, runningServer, withLock, writeAtomic } from "./comments/store.js";
const USAGE = [
    'usage:',
    '  darjeeling-comments list [--open] [--path /route] [--json] [--dir <path>]',
    '  darjeeling-comments resolve <id>... [--note "..."] [--status addressed|wontfix] [--dir <path>]',
    '  darjeeling-comments reopen <id>... [--dir <path>]',
    '  darjeeling-comments clear [<id>...] [--dir <path>]',
].join('\n');
/** The flags each command takes; `true` marks one that takes a value. */
const FLAGS = {
    list: { '--open': false, '--path': true, '--json': false, '--dir': true },
    resolve: { '--note': true, '--status': true, '--dir': true },
    reopen: { '--dir': true },
    clear: { '--dir': true },
};
/** How long `clear` waits for a running dev server to delete the cleared comments. */
const CLEAR_WAIT_MS = 5_000;
/** A failure to report and exit with; thrown, so a lock held around it is released on the way out. */
class CliError extends Error {
    code;
    constructor(message, code = 1) {
        super(message);
        this.code = code;
    }
}
function fail(message, code = 1) {
    throw new CliError(message, code);
}
function parseArgs(argv) {
    if (argv.includes('-h') || argv.includes('--help')) {
        console.log(USAGE);
        process.exit(0);
    }
    const [command, ...rest] = argv;
    if (!command)
        fail(`a command is required\n${USAGE}`, 2);
    const known = FLAGS[command];
    if (!known)
        fail(`unknown command ${JSON.stringify(command)}\n${USAGE}`, 2);
    const positionals = [];
    const flags = new Map();
    for (let i = 0; i < rest.length; i++) {
        const arg = rest[i];
        if (!arg.startsWith('--')) {
            positionals.push(arg);
            continue;
        }
        const eq = arg.indexOf('=');
        const name = eq === -1 ? arg : arg.slice(0, eq);
        if (!(name in known))
            fail(`${command} takes no ${name}\n${USAGE}`, 2);
        if (!known[name])
            flags.set(name, true);
        else if (eq !== -1)
            flags.set(name, arg.slice(eq + 1));
        else if (rest[i + 1] === undefined)
            fail(`${name} requires a value`, 2);
        else
            flags.set(name, rest[++i]);
    }
    return { command, positionals, flags };
}
function resolveStoreDir(dirFlag) {
    if (!dirFlag)
        return path.resolve(process.cwd(), '.darjeeling');
    const abs = path.resolve(dirFlag);
    if (path.basename(abs) === '.darjeeling')
        return abs;
    if (existsSync(path.join(abs, COMMENTS_FILE)) || existsSync(path.join(abs, AGENT_FILE)))
        return abs;
    return path.join(abs, '.darjeeling');
}
/** `agent` without entries whose comment is gone: deleted in the browser, or cleared and since applied by the dev server. */
function prune(agent, comments) {
    const ids = new Set(comments.map((c) => c.id));
    return Object.fromEntries(Object.entries(agent).filter(([id]) => ids.has(id)));
}
/** Reads both files, lets `change` edit the agent's entries, and writes them back pruned, holding the agent file's lock. */
async function updateAgent(dir, change) {
    if (!existsSync(dir))
        fail(`${dir} doesn't exist: run this in the site's folder, or pass --dir <site>`);
    const file = path.join(dir, AGENT_FILE);
    return withLock(file, async () => {
        const [comments, agent, receipts] = await Promise.all([readComments(dir, { strict: true }), readAgent(dir, { strict: true }), readReceipts(dir)]);
        const result = change(agent, comments, receipts);
        const next = prune(agent, comments);
        if (existsSync(file) || Object.keys(next).length)
            await writeAtomic(file, next);
        return result;
    });
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
async function main() {
    const { command, positionals, flags } = parseArgs(process.argv.slice(2));
    const dirFlag = flags.get('--dir');
    const storeDir = resolveStoreDir(typeof dirFlag === 'string' ? dirFlag : undefined);
    const shown = path.relative(process.cwd(), storeDir) || storeDir;
    if (command === 'list') {
        const onlyOpen = flags.has('--open');
        const pathFlag = flags.get('--path');
        const pathFilter = typeof pathFlag === 'string' ? normalizePathname(pathFlag) : null;
        const [comments, agent] = await Promise.all([readComments(storeDir, { strict: true }), readAgent(storeDir, { strict: true })]);
        const listed = comments.filter((c) => {
            if (pathFilter && normalizePathname(c.pathname) !== pathFilter)
                return false;
            const state = commentState(c, agent[c.id]);
            return onlyOpen ? state === 'open' : state !== 'cleared';
        });
        if (flags.has('--json')) {
            const out = {
                comments: listed.map((c) => ({ ...c, state: commentState(c, agent[c.id]) })),
                agent: Object.fromEntries(listed.filter((c) => agent[c.id]).map((c) => [c.id, agent[c.id]])),
            };
            console.log(JSON.stringify(out, null, 2));
        }
        else if (listed.length === 0) {
            console.log(onlyOpen ? 'No open comments.' : 'No comments.');
        }
        else {
            process.stdout.write(formatForAgent(listed, agent));
        }
        // Remember which version of each comment the agent was shown, so `resolve` can refuse one edited since.
        if (listed.length && existsSync(storeDir)) {
            const file = path.join(storeDir, READ_FILE);
            await withLock(file, async () => {
                const receipts = await readReceipts(storeDir);
                for (const c of listed)
                    receipts[c.id] = c.updatedAt;
                const ids = new Set(comments.map((c) => c.id));
                await writeAtomic(file, Object.fromEntries(Object.entries(receipts).filter(([id]) => ids.has(id))));
            }).catch(() => { });
        }
    }
    else if (command === 'resolve') {
        if (positionals.length === 0)
            fail('resolve requires a comment <id>', 2);
        const statusFlag = flags.get('--status') ?? 'addressed';
        if (statusFlag !== 'addressed' && statusFlag !== 'wontfix')
            fail(`--status must be "addressed" or "wontfix", got ${JSON.stringify(statusFlag)}`, 2);
        const status = statusFlag;
        const noteFlag = flags.get('--note');
        const note = typeof noteFlag === 'string' && noteFlag.trim() ? noteFlag.trim() : undefined;
        await updateAgent(storeDir, (agent, comments, receipts) => {
            const byId = new Map(comments.map((c) => [c.id, c]));
            const missing = positionals.filter((id) => !byId.has(id));
            if (missing.length)
                fail(`no comment ${missing.join(', ')} in ${path.join(shown, COMMENTS_FILE)} (\`darjeeling-comments list\` shows the ids)`);
            // An answer is to the version the agent read: one edited since `list` showed it needs reading again.
            const changed = positionals.filter((id) => receipts[id] !== undefined && receipts[id] !== byId.get(id).updatedAt);
            if (changed.length)
                fail(`${changed.join(', ')} changed after \`list\` last showed ${changed.length === 1 ? 'it' : 'them'}; run \`darjeeling-comments list --open\` and answer the new version`);
            const at = new Date().toISOString();
            for (const id of positionals)
                agent[id] = { status, ...(note ? { note } : {}), at, revision: byId.get(id).updatedAt };
        });
        for (const id of positionals)
            console.log(`Resolved ${id} (${status})`);
    }
    else if (command === 'reopen') {
        if (positionals.length === 0)
            fail('reopen requires a comment <id>', 2);
        const stillResolved = await updateAgent(storeDir, (agent, comments) => {
            const missing = positionals.filter((id) => !agent[id]);
            if (missing.length)
                fail(`the agent has not resolved ${missing.join(', ')}`);
            for (const id of positionals)
                delete agent[id];
            return new Set(comments.filter((c) => c.resolved).map((c) => c.id));
        });
        for (const id of positionals) {
            console.log(stillResolved.has(id) ? `Reopened ${id} for the agent; it stays resolved in the browser` : `Reopened ${id}`);
        }
    }
    else if (command === 'clear') {
        const cleared = await updateAgent(storeDir, (agent, comments) => {
            const byId = new Map(comments.map((c) => [c.id, c]));
            if (positionals.length) {
                const problems = positionals.flatMap((id) => {
                    const comment = byId.get(id);
                    if (!comment)
                        return [`${id} does not exist`];
                    const state = commentState(comment, agent[id]);
                    if (state === 'cleared' || agentCanClear(comment, agent[id]))
                        return [];
                    if (state === 'open')
                        return [`${id} is open; resolve it first`];
                    return [`${id} was resolved in the browser, not by the agent; delete it there`];
                });
                if (problems.length)
                    fail(`nothing cleared: ${problems.join('; ')}`);
            }
            const targets = positionals.length ? positionals.map((id) => byId.get(id)) : comments.filter((c) => agentCanClear(c, agent[c.id]));
            const at = new Date().toISOString();
            for (const c of targets) {
                const entry = agent[c.id];
                if (currentResolution(c, entry)?.cleared)
                    continue;
                agent[c.id] = { ...entry, revision: c.updatedAt, cleared: at };
            }
            return targets.map((c) => c.id);
        });
        if (cleared.length === 0) {
            console.log('Nothing to clear: the agent has resolved no comment that is still on the page.');
            return;
        }
        const list = `${plural(cleared.length, 'comment')} (${cleared.join(', ')})`;
        const server = await runningServer(storeDir);
        if (!server) {
            console.log(`Cleared ${list}. No dev server is running, so ${path.join(shown, COMMENTS_FILE)} is untouched: \`list\` leaves them out, and the next \`vite dev\` deletes them.`);
            return;
        }
        // The dev server deletes them from comments.json within one poll; once it has, the entries go too.
        // A comment edited or reopened in the browser meanwhile is no longer cleared, and stays.
        const deadline = Date.now() + CLEAR_WAIT_MS;
        let pending = cleared;
        let changed = [];
        while (pending.length && Date.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, 100));
            const [comments, agent] = await Promise.all([readComments(storeDir), readAgent(storeDir)]);
            const byId = new Map(comments.map((c) => [c.id, c]));
            changed = cleared.filter((id) => byId.has(id) && commentState(byId.get(id), agent[id]) !== 'cleared');
            pending = cleared.filter((id) => byId.has(id) && !changed.includes(id));
        }
        await updateAgent(storeDir, () => undefined);
        const gone = cleared.filter((id) => !pending.includes(id) && !changed.includes(id));
        const lines = [`Cleared ${list}.`];
        if (gone.length)
            lines.push(`The dev server at ${server.origin} took ${gone.length === cleared.length ? (gone.length === 1 ? 'it' : 'them') : gone.join(', ')} off the page.`);
        if (changed.length)
            lines.push(`${changed.join(', ')} changed in the browser meanwhile, so ${changed.length === 1 ? 'it stays' : 'they stay'} open.`);
        if (pending.length)
            lines.push(`It has not deleted ${pending.join(', ')} yet; \`list\` leaves ${pending.length === 1 ? 'it' : 'them'} out, and it deletes ${pending.length === 1 ? 'it' : 'them'} when it next reads ${AGENT_FILE}.`);
        console.log(lines.join(' '));
    }
}
try {
    await main();
}
catch (error) {
    if (!(error instanceof CliError || error instanceof StoreError))
        throw error;
    console.error(`darjeeling-comments: ${error.message}`);
    process.exitCode = error instanceof CliError ? error.code : 1;
}
