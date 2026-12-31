// Where a comment stands, read once from both files: the browser overlay, the dev server and the
// `darjeeling-comments` CLI all decide what is open, addressed, resolved or cleared here, so none of
// them can drift from the others. Pure, so it runs in the browser as well as in Node.
export function normalizePathname(value) {
    const cleaned = value.trim();
    if (!cleaned || cleaned === '/')
        return '/';
    return cleaned.startsWith('/') ? cleaned.replace(/\/+$/, '') || '/' : `/${cleaned.replace(/\/+$/, '')}`;
}
/**
 * The agent's resolution of `comment`, unless the comment changed after it: a resolution answers the
 * revision it was written against, so an edit or a reopen in the browser puts the comment back in the
 * agent's open list. Entries written before revisions were recorded always count.
 */
export function currentResolution(comment, resolution) {
    if (!resolution)
        return undefined;
    return resolution.revision === undefined || resolution.revision === comment.updatedAt ? resolution : undefined;
}
export function commentState(comment, resolution) {
    const current = currentResolution(comment, resolution);
    if (current?.cleared)
        return 'cleared';
    if (comment.resolved)
        return 'resolved';
    return current?.status ?? 'open';
}
/**
 * Whether the agent may clear `comment`: it resolved it, and nobody has reopened or edited it since
 * (resolving it in the browser keeps it clearable). A comment resolved in the browser that the agent
 * never answered stays the browser's to delete.
 */
export function agentCanClear(comment, resolution) {
    const state = commentState(comment, resolution);
    return resolution !== undefined && state !== 'open' && state !== 'cleared';
}
/** Comments as Markdown grouped by source file, for an agent: `darjeeling-comments list` and the drawer's Copy for agent. */
export function formatForAgent(comments, agent) {
    const sorted = [...comments].sort((a, b) => {
        const fa = a.source?.file ?? '\uffff';
        const fb = b.source?.file ?? '\uffff';
        if (fa !== fb)
            return fa.localeCompare(fb);
        return (a.source?.startLine ?? 0) - (b.source?.startLine ?? 0);
    });
    const byFile = new Map();
    for (const c of sorted) {
        const key = c.source?.file ?? '(no source location)';
        byFile.set(key, [...(byFile.get(key) ?? []), c]);
    }
    const sections = [];
    for (const [file, list] of byFile) {
        const lines = [`## ${file}`];
        for (const c of list) {
            const loc = c.source ? `${c.source.file}:${c.source.startLine}-${c.source.endLine}` : c.pathname;
            const res = agent[c.id];
            const current = currentResolution(c, res);
            const state = commentState(c, res);
            const tag = state === 'open' ? '' : ` [${state}]`;
            const heading = c.headingId ? ` #${c.headingId}` : '';
            lines.push('', `### ${loc} (\`${c.id}\`) — \`${c.pathname}\`${heading}${tag}`);
            const prefix = c.quote.prefix ? `…${c.quote.prefix.trimStart()}` : '';
            const suffix = c.quote.suffix ? `${c.quote.suffix.trimEnd()}…` : '';
            lines.push(`> ${`${prefix}**${c.quote.exact}**${suffix}`.replace(/\n+/g, ' ')}`, '', c.body);
            if (res?.note)
                lines.push('', current ? `_Agent (${res.status}): ${res.note}_` : `_Agent, before the comment last changed (${res.status}): ${res.note}_`);
        }
        sections.push(lines.join('\n'));
    }
    return `${sections.join('\n\n')}\n`;
}
