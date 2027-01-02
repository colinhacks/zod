export type CommentSource = {
    file: string;
    startLine: number;
    endLine: number;
};
export type TextQuoteSelector = {
    exact: string;
    prefix: string;
    suffix: string;
};
export type InlineComment = {
    id: string;
    pathname: string;
    body: string;
    quote: TextQuoteSelector;
    headingId?: string;
    source?: CommentSource;
    resolved: boolean;
    createdAt: string;
    updatedAt: string;
};
export type AgentResolutionStatus = 'addressed' | 'wontfix';
export type AgentResolution = {
    status: AgentResolutionStatus;
    note?: string;
    at: string;
    /** The comment's `updatedAt` this resolution answers: an edit or a reopen after it makes the resolution stale. */
    revision?: string;
    /** When the agent cleared the comment: the dev server deletes it from `comments.json`. */
    cleared?: string;
};
/** Where a comment stands once both files are read together (`commentState` in `./state.ts`). */
export type CommentState = 'open' | 'addressed' | 'wontfix' | 'resolved' | 'cleared';
export type CommentsStore = {
    version: 1;
    comments: InlineComment[];
};
export type CommentsPayload = {
    comments: InlineComment[];
    agent: Record<string, AgentResolution>;
};
