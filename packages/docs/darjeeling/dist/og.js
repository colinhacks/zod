import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// A page's link preview, drawn at build time (HANDBOOK, "Link previews"): the site's logo at the top left
// and the page's title at the foot, beside the site's mark blown up and cropped by the card's edges in
// a faded colour, 1200 by 630, in the site's colours and fonts. Drawn by @vercel/og's ImageResponse
// (Satori), which lays out flex boxes only, so every element with more than one child is a flex box.
// Run in Node only, by Darjeeling's card route (`routes/og.ts`) or by a site's own route for pages
// outside the site's folder of pages (a blog post).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
export const ogSize = { width: 1200, height: 630 };
const PAD = 64;
const LOGO = 44;
const COLUMN = 470;
// The mark is drawn 720px tall from 560px in, its middle on the card's, so its far side runs off the
// right edge and its top and bottom off the card's.
const MARK = 720;
const MARK_LEFT = 560;
const MONO = 'Geist Mono';
// Geist Mono centres narrow glyphs in the 0.6em cell. Hang their extra left bearing
// outside the column so the ink, particularly a leading dot, lines up with the logo.
const monoInset = (text) => text.startsWith('.') ? 0.22 : /^[jr]/.test(text) ? 0.105 : 0.05;
/**
 * Text with each space a no-break space and a zero-width space after it: Satori measures a word and
 * the space after it apart, and in some fonts (Geist) that spreads the gap before some words to
 * nearly twice the rest, while a no-break space is measured with its word; the zero-width space is
 * where the line may still break.
 */
const evenSpaces = (text) => text.replace(/ /g, ' ​');
function Card({ page, options }) {
    const { titleFont, titleWeight = 600, mark } = options;
    // Satori reads a `fontFamily` that is there but undefined as a name, and fails.
    const font = { fontWeight: titleWeight, ...(titleFont && { fontFamily: titleFont }) };
    const color = { background: '#0e0e0e', title: '#fafafa', mark: 'rgba(251, 196, 14, 0.2)', accent: '#fbc40e', ...options.colors };
    // Long titles use a smaller size. Fit code on one line before wrapping unusually long identifiers.
    const parts = page.titleParts?.some((part) => part.code) ? page.titleParts : undefined;
    const longestCode = parts?.reduce((n, part) => part.code ? Math.max(n, part.text.length) : n, 1) ?? 1;
    const size = Math.min(page.title.length > 10 ? 64 : 96, Math.max(38, Math.floor(COLUMN / (longestCode * 0.6))));
    const trail = page.breadcrumbs;
    const crumbSize = trail && trail.join(' / ').length > 25 ? 24 : 28;
    const inset = parts?.[0]?.code ? monoInset(page.title) : 0.05;
    const style = { marginLeft: -size * inset, ...font, fontSize: size, lineHeight: 1.05, letterSpacing: -size * 0.03, color: color.title };
    const title = parts ? (_jsx("div", { style: { ...style, display: 'flex', flexWrap: 'wrap', maxHeight: size * 1.05 * (size > 64 ? 2 : 4), overflow: 'hidden' }, children: parts.flatMap(({ text, code }, i) => text.split(/(?<=\s)/).map((word, j) => (_jsx("span", { style: code ? { fontFamily: MONO, fontWeight: 400, wordBreak: 'break-all' } : {}, children: evenSpaces(word) }, `${i}-${j}`)))) })) : _jsx("div", { style: { ...style, display: 'block', lineClamp: 2 }, children: evenSpaces(page.title) });
    const [, , w = 1, h = 1] = mark ? mark.viewBox.split(/[\s,]+/).map(Number) : [];
    return (_jsxs("div", { style: { display: 'flex', position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: color.background }, children: [mark ? (_jsx("svg", { style: { position: 'absolute', left: MARK_LEFT, top: (ogSize.height - MARK) / 2 }, width: (MARK * w) / h, height: MARK, viewBox: mark.viewBox, children: _jsx("path", { fill: color.mark, d: mark.d }) })) : null, _jsxs("div", { style: { display: 'flex', position: 'absolute', left: PAD, top: PAD, bottom: PAD - size * 0.17, width: COLUMN, flexDirection: 'column', justifyContent: 'space-between' }, children: [_jsx("div", { style: { display: 'flex', alignItems: 'center', height: LOGO }, children: options.logo?.(page) ?? _jsx("div", { style: { display: 'flex', ...font, fontSize: LOGO * 0.8, color: color.title }, children: page.name }) }), trail?.length ? (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: 14 }, children: [_jsx("div", { style: { display: 'flex', flexWrap: 'wrap', marginLeft: -crumbSize * monoInset(trail[0]), fontFamily: MONO, fontWeight: 400, fontSize: crumbSize, lineHeight: 1.2 }, children: trail.map((label, i) => (_jsxs("div", { style: { display: 'flex', maxWidth: '100%', paddingRight: crumbSize * 0.4 }, children: [_jsx("span", { style: { color: color.title, opacity: 0.8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: label }), _jsx("span", { style: { marginLeft: crumbSize * 0.4, color: color.accent, transform: 'translateY(1.5px)' }, children: "/" })] }, i))) }), title] })) : title] })] }));
}
/** A page's card as a PNG response, for a route's loader. */
export async function ogCard(page, options = {}) {
    const { ImageResponse } = await import('@vercel/og');
    const fonts = await Promise.all((options.fonts ?? []).map(async (font) => ({ name: font.name, weight: font.weight ?? 400, style: 'normal', data: await readFile(path.resolve(font.file)) })));
    if (page.breadcrumbs?.length || page.titleParts?.some((part) => part.code)) {
        // Passing fonts replaces ImageResponse's built-in Geist. Keep that face for prose
        // on sites that didn't supply a title font. Neither font is sent to the browser.
        if (!fonts.length)
            fonts.push({ name: 'Geist', weight: 400, style: 'normal', data: await readFile(new URL('Geist-Regular.ttf', import.meta.resolve('@vercel/og'))) });
        fonts.push({ name: MONO, weight: 400, style: 'normal', data: await readFile(new URL('./fonts/GeistMono-400.ttf', import.meta.url)) });
    }
    return new ImageResponse(_jsx(Card, { page: page, options: options }), { ...ogSize, ...(fonts.length ? { fonts } : {}) });
}
