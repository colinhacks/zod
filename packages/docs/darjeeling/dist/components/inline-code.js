import { jsx as _jsx } from "react/jsx-runtime";
/** The longest word kept on one line: 24 characters fit a phone's column beside a list's indent. */
const WHOLE = 24;
/**
 * Inline code, whose words are never cut. A browser may end a line after a hyphen, a slash or a
 * colon, so `--privileged` was drawn as `-` on one line and `-privileged` on the next. Each word that
 * holds such a character is kept whole (`dk-word` in style.css), and a longer piece of code still
 * wraps at its spaces; one with no wrap at all ran past the column's edge. A word over `WHOLE`
 * characters, such as a connection string, wraps where it must.
 */
export function InlineCode({ children, ...props }) {
    return _jsx("code", { ...props, children: typeof children === 'string' ? words(children) : children });
}
function words(code) {
    if (!/[^\w\s.]/.test(code))
        return code;
    return code.split(/(\s+)/).map((word, i) => word.length <= WHOLE && /[^\w\s.]/.test(word) ? (_jsx("span", { className: "dk-word", children: word }, i)) : (word));
}
