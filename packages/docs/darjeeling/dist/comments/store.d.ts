import type { AgentResolution, InlineComment } from './types.ts';
export declare const COMMENTS_FILE = "comments.json";
export declare const AGENT_FILE = "comments-agent.json";
export declare const READ_FILE = "comments-agent-read.json";
export declare const SERVER_FILE = "server.json";
/** A file the CLI must not act on: one that exists but doesn't parse, or a lock it can't get. */
export declare class StoreError extends Error {
}
/** The running dev server, as `server.json` records it. */
export type ServerRecord = {
    pid: number;
    origin: string;
};
export declare function readJson<T>(file: string, fallback: T): Promise<T>;
/** Writes through a temporary file and a rename, so a reader never sees half a file. */
export declare function writeAtomic(file: string, data: unknown): Promise<void>;
export declare function readComments(dir: string, { strict }?: {
    strict?: boolean | undefined;
}): Promise<InlineComment[]>;
export declare const readAgent: (dir: string, { strict }?: {
    strict?: boolean | undefined;
}) => Promise<Record<string, AgentResolution>>;
/** The `updatedAt` of each comment as `list` last showed it to an agent. */
export declare const readReceipts: (dir: string, { strict }?: {
    strict?: boolean | undefined;
}) => Promise<Record<string, string>>;
/** The size and modification time of `file`, which change whenever it is written. */
export declare function fileSignature(file: string): Promise<string>;
/**
 * Runs `fn` holding `<file>.lock`, so agents running the CLI side by side (one `resolve` per comment,
 * in parallel) never lose each other's writes to `file`. The lock is a directory holding its owner's
 * token. One older than 10 seconds belonged to a process that died holding it: it is renamed away (only
 * one taker can win the rename) and checked to be the lock that was judged stale, and the holder only
 * ever removes a lock that still holds its own token.
 */
export declare function withLock<T>(file: string, fn: () => Promise<T>): Promise<T>;
/** The dev server serving this `.darjeeling/`, if one is running. */
export declare function runningServer(dir: string): Promise<ServerRecord | null>;
