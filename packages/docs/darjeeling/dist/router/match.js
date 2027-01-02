// A route's address pattern, as React Router wrote them: segments of plain text (`llms.txt`,
// `og/index.png`), `:name` and `:name?` for one segment, `*` for the rest of the address. Run in the
// browser and at build time alike.
const compiled = new Map();
function compile(pattern) {
    let entry = compiled.get(pattern);
    if (entry)
        return entry;
    const names = [];
    let score = 0;
    let source = '';
    for (const segment of pattern.split('/').filter(Boolean)) {
        if (segment === '*') {
            names.push('*');
            source += '(?:/(.*))?';
        }
        else if (segment.startsWith(':')) {
            const optional = segment.endsWith('?');
            names.push(segment.slice(1, optional ? -1 : undefined));
            source += optional ? '(?:/([^/]+))?' : '/([^/]+)';
            score += optional ? 1 : 2;
        }
        else {
            source += '/' + segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            score += 10;
        }
    }
    entry = { re: new RegExp(`^${source}/?$`, 'i'), names, score };
    compiled.set(pattern, entry);
    return entry;
}
/** The params of `pathname` (no base) under `pattern`, or null when it does not match. */
export function matchPath(pattern, pathname) {
    const { re, names } = compile(pattern);
    const found = re.exec(pathname);
    if (!found)
        return null;
    const params = {};
    names.forEach((name, i) => {
        const value = found[i + 1];
        params[name] = value === undefined ? undefined : decodeURIComponent(value);
    });
    return params;
}
/** The route `pathname` (no base) goes to, the one of most plain segments first, as React Router ranks them. */
export function matchRoute(routes, pathname) {
    let best = null;
    for (const route of routes) {
        const params = matchPath(route.path, pathname);
        if (!params)
            continue;
        const { score } = compile(route.path);
        if (!best || score > best.score)
            best = { route, params, score };
    }
    return best && { route: best.route, params: best.params };
}
/** Whether a pattern names exactly one address. */
export const isStatic = (pattern) => !pattern.split('/').some((segment) => segment.startsWith(':') || segment === '*');
/** The base without its trailing slash: `''` for `/`, `/docs` for `/docs/`. */
export const trimBase = (base) => base.replace(/\/+$/, '');
/** An address without the base, or null when it is outside it. */
export function stripBase(pathname, base) {
    const b = trimBase(base);
    if (!b)
        return pathname || '/';
    if (pathname === b)
        return '/';
    return pathname.startsWith(`${b}/`) ? pathname.slice(b.length) : null;
}
/** An address of the site (`/guide`) with the base before it (`/docs/guide`; `/docs` for `/`). */
export function withBase(pathname, base) {
    const b = trimBase(base);
    if (!b)
        return pathname;
    return pathname === '/' ? b : b + pathname;
}
/** Where a page's loader data is written at build time and served under the dev server: `/__data/guide.json`, `/__data/index.json` for `/`. */
export const dataPath = (pathname) => `/__data${pathname === '/' ? '/index' : pathname.replace(/\/$/, '')}.json`;
