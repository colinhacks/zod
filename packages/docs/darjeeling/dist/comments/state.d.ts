import type { AgentResolution, CommentState, InlineComment } from './types.ts';
export declare function normalizePathname(value: string): string;
/**
 * The agent's resolution of `comment`, unless the comment changed after it: a resolution answers the
 * revision it was written against, so an edit or a reopen in the browser puts the comment back in the
 * agent's open list. Entries written before revisions were recorded always count.
 */
export declare function currentResolution(comment: InlineComment, resolution: AgentResolution | undefined): AgentResolution | undefined;
export declare function commentState(comment: InlineComment, resolution: AgentResolution | undefined): CommentState;
/**
 * Whether the agent may clear `comment`: it resolved it, and nobody has reopened or edited it since
 * (resolving it in the browser keeps it clearable). A comment resolved in the browser that the agent
 * never answered stays the browser's to delete.
 */
export declare function agentCanClear(comment: InlineComment, resolution: AgentResolution | undefined): boolean;
/** Comments as Markdown grouped by source file, for an agent: `darjeeling-comments list` and the drawer's Copy for agent. */
export declare function formatForAgent(comments: readonly InlineComment[], agent: Readonly<Record<string, AgentResolution>>): string;
