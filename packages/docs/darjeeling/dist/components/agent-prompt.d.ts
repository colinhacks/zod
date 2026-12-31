import { type ReactNode } from 'react';
/** The selector of an agent card (its `data-agent-prompt`), by which `<CopyAgentPrompt>` finds the card it copies. */
export declare const AGENT_PROMPT_SELECTOR = "[data-agent-prompt]";
/**
 * The prompt an agent card holds, as plain text: its code block's lines, as Shiki writes them (one
 * `.line` element each). The card's Copy button and `<CopyAgentPrompt>` at the top of the page both
 * copy this, so the prompt is written once, in the page's code block.
 */
export declare function agentPromptText(card: Element): string;
/**
 * The instructions a coding agent follows to set the product up in a project: a complete,
 * copyable instruction block that is visually obvious. A standard callout (./callout.tsx) titled for the product, a note,
 * then the prompt, an ordinary code block, copied with the code block's own copy icon or with
 * `<CopyAgentPrompt>` at the top of the page; the code block shows six lines and scrolls (style.css).
 * It was a card of its own until 2026-10-21. The wrapper carries `data-agent-prompt`, by which `<CopyAgentPrompt>` finds it.
 * A footer under the prompt holds the card's own "Copy instructions", in the accent, at its right.
 */
export declare function AgentPrompt({ title, note, children, }: {
    title: string;
    note?: string;
    children: ReactNode;
}): import("react").JSX.Element;
