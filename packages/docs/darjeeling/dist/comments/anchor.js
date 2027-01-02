// Non-destructive W3C TextQuoteSelector anchoring and CSS Custom Highlight API rendering.
// Never mutates the page DOM with `<mark>` wrappers, so React hydration and Fast Refresh stay intact.
const IGNORED_SELECTOR = '#darjeeling-comments-root, script, style, noscript, template, textarea, input, select, [hidden], [data-state="inactive"]';
const BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, tr, td, th, div, section, article, header, footer, figcaption';
const CONTEXT_LEN = 32;
const HIGHLIGHT_STYLE_ID = 'darjeeling-comments-highlights';
function getHighlightRegistry() {
    if (typeof CSS === 'undefined' || !('highlights' in CSS))
        return null;
    const reg = CSS.highlights;
    return reg ?? null;
}
function createHighlight(ranges, priority) {
    const Ctor = globalThis.Highlight;
    if (!Ctor)
        return null;
    const h = new Ctor(...ranges);
    h.priority = priority;
    return h;
}
/** Injects document-level `::highlight(...)` styles (shadow stylesheets cannot style light-DOM highlights). */
export function ensureHighlightStyles() {
    if (document.getElementById(HIGHLIGHT_STYLE_ID))
        return;
    const style = document.createElement('style');
    style.id = HIGHLIGHT_STYLE_ID;
    style.textContent = `
::highlight(dk-comment) {
  background-color: color-mix(in srgb, var(--dk-accent, #f59e0b) 24%, transparent);
}
::highlight(dk-comment-addressed) {
  background-color: rgba(34, 197, 94, 0.22);
}
::highlight(dk-comment-active) {
  background-color: color-mix(in srgb, var(--dk-accent, #f59e0b) 44%, transparent);
}
::highlight(dk-comment-draft) {
  background-color: color-mix(in srgb, var(--dk-accent, #f59e0b) 36%, transparent);
}
.dark ::highlight(dk-comment) {
  background-color: color-mix(in srgb, var(--dk-accent, #fbc40e) 22%, transparent);
}
.dark ::highlight(dk-comment-addressed) {
  background-color: rgba(34, 197, 94, 0.24);
}
.dark ::highlight(dk-comment-active) {
  background-color: color-mix(in srgb, var(--dk-accent, #fbc40e) 40%, transparent);
}
.dark ::highlight(dk-comment-draft) {
  background-color: color-mix(in srgb, var(--dk-accent, #fbc40e) 32%, transparent);
}
`;
    document.head.appendChild(style);
}
/** Primary content container of a Darjeeling page, falling back to `document.body`. */
export function getContentRoot() {
    return document.querySelector('#dk-page') ?? document.querySelector('main') ?? document.querySelector('article') ?? document.body;
}
/** Builds a flat text representation of visible text nodes under `root`, separating distinct blocks with `\n`. */
export function buildTextIndex(root = getContentRoot()) {
    const segments = [];
    let text = '';
    let lastBlock = null;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const parent = node.parentElement;
            if (!parent || parent.closest(IGNORED_SELECTOR))
                return NodeFilter.FILTER_REJECT;
            return node.nodeValue && node.nodeValue.length > 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        },
    });
    let current = walker.nextNode();
    while (current) {
        const value = current.nodeValue ?? '';
        const block = current.parentElement?.closest(BLOCK_SELECTOR) ?? null;
        if (segments.length > 0 && block !== lastBlock && !text.endsWith('\n') && !value.startsWith('\n')) {
            text += '\n';
        }
        const start = text.length;
        text += value;
        segments.push({ node: current, start, end: text.length });
        lastBlock = block;
        current = walker.nextNode();
    }
    return { text, segments };
}
function pointToOffset(index, container, offset) {
    if (container.nodeType === Node.TEXT_NODE) {
        for (const seg of index.segments) {
            if (seg.node === container)
                return seg.start + Math.min(offset, seg.end - seg.start);
        }
    }
    const probe = document.createRange();
    try {
        probe.setStart(container, offset);
        probe.collapse(true);
    }
    catch {
        return 0;
    }
    for (const seg of index.segments) {
        try {
            if (probe.comparePoint(seg.node, 0) >= 0)
                return seg.start;
        }
        catch {
            continue;
        }
    }
    return index.text.length;
}
function offsetsToRange(index, startIdx, endIdx) {
    if (startIdx < 0 || endIdx <= startIdx || endIdx > index.text.length)
        return null;
    let startNode = null;
    let startOffset = 0;
    let endNode = null;
    let endOffset = 0;
    for (const seg of index.segments) {
        if (!startNode) {
            if (seg.start <= startIdx && startIdx < seg.end) {
                startNode = seg.node;
                startOffset = startIdx - seg.start;
            }
            else if (seg.start > startIdx && seg.start < endIdx) {
                startNode = seg.node;
                startOffset = 0;
            }
        }
        if (seg.start < endIdx && endIdx <= seg.end) {
            endNode = seg.node;
            endOffset = endIdx - seg.start;
            break;
        }
        if (seg.end <= endIdx) {
            endNode = seg.node;
            endOffset = seg.end - seg.start;
        }
    }
    if (!startNode || !endNode)
        return null;
    const range = document.createRange();
    range.setStart(startNode, startOffset);
    range.setEnd(endNode, endOffset);
    return range;
}
/** Parses `data-dk-source="<relPath>:<startLine>-<endLine>"`. */
export function parseSourceAttr(raw) {
    if (!raw)
        return undefined;
    const colon = raw.lastIndexOf(':');
    if (colon <= 0)
        return undefined;
    const file = raw.slice(0, colon);
    const m = /^(\d+)-(\d+)$/.exec(raw.slice(colon + 1));
    if (!m)
        return undefined;
    const startLine = Number(m[1]);
    const endLine = Number(m[2]);
    if (!Number.isInteger(startLine) || !Number.isInteger(endLine) || startLine < 1 || endLine < startLine)
        return undefined;
    return { file, startLine, endLine };
}
function elementForPoint(container, offset) {
    if (container.nodeType === Node.TEXT_NODE)
        return container.parentElement;
    if (container.nodeType === Node.ELEMENT_NODE) {
        const el = container;
        const child = el.childNodes[offset] ?? el.childNodes[offset - 1];
        if (child?.nodeType === Node.ELEMENT_NODE)
            return child;
        if (child?.nodeType === Node.TEXT_NODE)
            return child.parentElement;
        return el;
    }
    return null;
}
function mergeSources(sources) {
    if (sources.length === 0)
        return undefined;
    const first = sources[0];
    let startLine = first.startLine;
    let endLine = first.endLine;
    for (let i = 1; i < sources.length; i++) {
        const s = sources[i];
        if (s.file !== first.file)
            continue;
        if (s.startLine < startLine)
            startLine = s.startLine;
        if (s.endLine > endLine)
            endLine = s.endLine;
    }
    return { file: first.file, startLine, endLine };
}
function extractSourceForRange(range) {
    const startEl = elementForPoint(range.startContainer, range.startOffset);
    const endEl = elementForPoint(range.endContainer, range.endOffset);
    const found = [];
    const s1 = parseSourceAttr(startEl?.closest('[data-dk-source]')?.getAttribute('data-dk-source'));
    const s2 = parseSourceAttr(endEl?.closest('[data-dk-source]')?.getAttribute('data-dk-source'));
    if (s1)
        found.push(s1);
    if (s2)
        found.push(s2);
    // Also include any `[data-dk-source]` nodes intersected by a multi-block range.
    const ancestor = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
    if (ancestor) {
        for (const el of ancestor.querySelectorAll('[data-dk-source]')) {
            if (el.closest(IGNORED_SELECTOR))
                continue;
            try {
                if (!range.intersectsNode(el))
                    continue;
            }
            catch {
                continue;
            }
            const parsed = parseSourceAttr(el.getAttribute('data-dk-source'));
            if (parsed)
                found.push(parsed);
        }
    }
    return mergeSources(found);
}
function findHeadingId(range) {
    const startEl = elementForPoint(range.startContainer, range.startOffset);
    if (!startEl)
        return undefined;
    const closestHeading = startEl.closest('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]');
    if (closestHeading?.id)
        return closestHeading.id;
    let best;
    for (const heading of document.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]')) {
        if (heading.closest(IGNORED_SELECTOR))
            continue;
        const pos = heading.compareDocumentPosition(startEl);
        if (pos & Node.DOCUMENT_POSITION_FOLLOWING || heading.contains(startEl)) {
            best = heading.id;
        }
        else if (pos & Node.DOCUMENT_POSITION_PRECEDING) {
            break;
        }
    }
    return best;
}
/** Captures a DOM Range into a W3C TextQuoteSelector + headingId + MDX source location. */
export function captureSelection(range) {
    if (range.collapsed)
        return null;
    const startEl = elementForPoint(range.startContainer, range.startOffset);
    const endEl = elementForPoint(range.endContainer, range.endOffset);
    if (startEl?.closest(IGNORED_SELECTOR) || endEl?.closest(IGNORED_SELECTOR))
        return null;
    const contentRoot = getContentRoot();
    const root = contentRoot.contains(range.commonAncestorContainer) ? contentRoot : document.body;
    const index = buildTextIndex(root);
    let startIdx = pointToOffset(index, range.startContainer, range.startOffset);
    let endIdx = pointToOffset(index, range.endContainer, range.endOffset);
    if (endIdx <= startIdx)
        return null;
    // Trim leading/trailing whitespace so quotes and highlight edges stay crisp.
    while (startIdx < endIdx && /\s/.test(index.text[startIdx]))
        startIdx++;
    while (endIdx > startIdx && /\s/.test(index.text[endIdx - 1]))
        endIdx--;
    if (endIdx <= startIdx)
        return null;
    const exact = index.text.slice(startIdx, endIdx);
    const prefix = index.text.slice(Math.max(0, startIdx - CONTEXT_LEN), startIdx);
    const suffix = index.text.slice(endIdx, Math.min(index.text.length, endIdx + CONTEXT_LEN));
    const cleanRange = offsetsToRange(index, startIdx, endIdx) ?? range.cloneRange();
    return {
        quote: { exact, prefix, suffix },
        headingId: findHeadingId(cleanRange),
        source: extractSourceForRange(cleanRange),
        range: cleanRange,
    };
}
function commonSuffixLen(a, b) {
    let len = 0;
    const max = Math.min(a.length, b.length);
    while (len < max && a[a.length - 1 - len] === b[b.length - 1 - len])
        len++;
    return len;
}
function commonPrefixLen(a, b) {
    let len = 0;
    const max = Math.min(a.length, b.length);
    while (len < max && a[len] === b[len])
        len++;
    return len;
}
function collapseWhitespaceWithMap(input) {
    let text = '';
    const map = [];
    let inSpace = false;
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (/\s/.test(ch)) {
            if (!inSpace && text.length > 0) {
                text += ' ';
                map.push(i);
                inSpace = true;
            }
        }
        else {
            text += ch;
            map.push(i);
            inSpace = false;
        }
    }
    if (text.endsWith(' ')) {
        text = text.slice(0, -1);
        map.pop();
    }
    return { text, map };
}
function scoreCandidate(index, startIdx, endIdx, prefix, suffix, source) {
    const before = index.text.slice(Math.max(0, startIdx - CONTEXT_LEN), startIdx);
    const after = index.text.slice(endIdx, Math.min(index.text.length, endIdx + CONTEXT_LEN));
    let score = commonSuffixLen(before, prefix) * 2 + commonPrefixLen(after, suffix) * 2;
    if (source) {
        const range = offsetsToRange(index, startIdx, endIdx);
        const candidateSource = range ? extractSourceForRange(range) : undefined;
        if (candidateSource && candidateSource.file === source.file) {
            score += 4;
            if (candidateSource.startLine <= source.endLine && candidateSource.endLine >= source.startLine) {
                score += 12;
            }
        }
    }
    return score;
}
/** Re-anchors a TextQuoteSelector to a live DOM Range on the current page, or null if unanchored. */
export function anchorQuote(quote, source, prebuiltIndex) {
    if (!quote.exact)
        return null;
    const index = prebuiltIndex ?? buildTextIndex();
    // 1. Exact substring search.
    const exactMatches = [];
    let at = index.text.indexOf(quote.exact);
    while (at !== -1) {
        exactMatches.push(at);
        at = index.text.indexOf(quote.exact, at + 1);
    }
    if (exactMatches.length > 0) {
        let bestAt = exactMatches[0];
        let bestScore = -1;
        for (const pos of exactMatches) {
            const score = scoreCandidate(index, pos, pos + quote.exact.length, quote.prefix, quote.suffix, source);
            if (score > bestScore) {
                bestScore = score;
                bestAt = pos;
            }
        }
        return offsetsToRange(index, bestAt, bestAt + quote.exact.length);
    }
    // 2. Whitespace-collapsed fallback (handles soft line breaks / inline formatting whitespace changes).
    const collapsedExact = quote.exact.replace(/\s+/g, ' ').trim();
    if (!collapsedExact)
        return null;
    const collapsed = collapseWhitespaceWithMap(index.text);
    const normMatches = [];
    let nat = collapsed.text.indexOf(collapsedExact);
    while (nat !== -1) {
        normMatches.push(nat);
        nat = collapsed.text.indexOf(collapsedExact, nat + 1);
    }
    if (normMatches.length === 0)
        return null;
    const normPrefix = quote.prefix.replace(/\s+/g, ' ');
    const normSuffix = quote.suffix.replace(/\s+/g, ' ');
    let bestRange = null;
    let bestScore = -1;
    for (const pos of normMatches) {
        const rawStart = collapsed.map[pos];
        const lastCharPos = pos + collapsedExact.length - 1;
        const rawEnd = lastCharPos < collapsed.map.length ? collapsed.map[lastCharPos] + 1 : index.text.length;
        if (rawStart === undefined || rawEnd <= rawStart)
            continue;
        const score = scoreCandidate(index, rawStart, rawEnd, normPrefix, normSuffix, source);
        if (score > bestScore) {
            bestScore = score;
            bestRange = offsetsToRange(index, rawStart, rawEnd);
        }
    }
    return bestRange;
}
/** Anchors all comments for the current page in one pass over the DOM text index. */
export function anchorPageComments(comments) {
    const contentRoot = getContentRoot();
    const primaryIndex = buildTextIndex(contentRoot);
    let bodyIndex = null;
    const map = new Map();
    for (const comment of comments) {
        let range = anchorQuote(comment.quote, comment.source, primaryIndex);
        if (!range && contentRoot !== document.body) {
            bodyIndex ??= buildTextIndex(document.body);
            range = anchorQuote(comment.quote, comment.source, bodyIndex);
        }
        if (range)
            map.set(comment.id, range);
    }
    return map;
}
/** Syncs all four CSS Custom Highlight groups without mutating the page DOM. */
export function syncHighlights(groups) {
    const reg = getHighlightRegistry();
    if (!reg)
        return;
    const setGroup = (name, ranges, priority) => {
        if (ranges.length === 0) {
            reg.delete(name);
            return;
        }
        const h = createHighlight(ranges, priority);
        if (h)
            reg.set(name, h);
    };
    setGroup('dk-comment', groups.open, 1);
    setGroup('dk-comment-addressed', groups.addressed, 1);
    setGroup('dk-comment-active', groups.active, 2);
    setGroup('dk-comment-draft', groups.draft, 3);
}
/** Hit-tests `(x, y)` viewport coordinates against anchored comment ranges. */
export function hitTestComments(x, y, anchored, commentsById) {
    const matched = new Set();
    const reg = getHighlightRegistry();
    if (reg?.highlightsFromPoint) {
        try {
            const hits = reg.highlightsFromPoint(x, y);
            const hitRanges = new Set();
            for (const hit of hits) {
                for (const r of hit.ranges)
                    hitRanges.add(r);
            }
            if (hitRanges.size > 0) {
                for (const [id, range] of anchored) {
                    if (hitRanges.has(range))
                        matched.add(id);
                }
            }
        }
        catch {
            // Fall through to client rect hit testing.
        }
    }
    if (matched.size === 0) {
        const PAD = 2;
        for (const [id, range] of anchored) {
            const rects = range.getClientRects();
            for (let i = 0; i < rects.length; i++) {
                const r = rects[i];
                if (r.width <= 0 || r.height <= 0)
                    continue;
                if (x >= r.left - PAD && x <= r.right + PAD && y >= r.top - PAD && y <= r.bottom + PAD) {
                    matched.add(id);
                    break;
                }
            }
        }
    }
    if (matched.size === 0)
        return null;
    let bestId = null;
    let bestLen = Infinity;
    for (const id of matched) {
        const len = commentsById.get(id)?.quote.exact.length ?? Infinity;
        if (len < bestLen) {
            bestLen = len;
            bestId = id;
        }
    }
    return bestId;
}
/** Formats a CommentSource as `file:startLine-endLine` (or `file:line` when single-line). */
export function formatSource(source) {
    if (!source)
        return '';
    return source.startLine === source.endLine ? `${source.file}:${source.startLine}` : `${source.file}:${source.startLine}-${source.endLine}`;
}
