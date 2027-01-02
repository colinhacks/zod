/**
 * "Copy agent prompt" at the top of the page, on the title's row (`titleAside` of `DocsShell`): the
 * call to action at the very top of the page, a plain button. It copies what the page's
 * agent card (`<AgentPrompt>`) copies, found in the page by its `data-agent-prompt`, so the prompt
 * is written once, in the card's code block. A page without a card shows no button, unless it is
 * given the prompt as `text`, for a site whose card is on another page.
 */
export declare function CopyAgentPrompt({ label, text }: {
    label?: string;
    text?: string;
}): import("react").JSX.Element | null;
