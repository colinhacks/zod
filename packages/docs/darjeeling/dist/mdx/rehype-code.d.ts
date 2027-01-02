import type { BuiltinLanguage, BuiltinTheme, CodeToHastOptionsCommon, HighlighterCore, LanguageInput, ShikiTransformer, ThemeRegistrationAny } from 'shiki';
/**
 * Work a transformer leaves for after its block is highlighted, on `this.meta._darjeeling_postprocess`:
 * ./twoslash-transformer.ts loads a popup's language this way.
 */
export type Postprocess = (ctx: {
    highlighter: HighlighterCore;
}) => Promise<void>;
/** A hast node, as much of one as the plugin reads. */
type HastNode = {
    type: string;
    tagName?: string;
    value?: string;
    data?: {
        meta?: string;
    };
    properties?: Record<string, unknown>;
    children?: HastNode[];
};
/** A Shiki theme: a bundled theme's name, or a theme object. */
export type Theme = BuiltinTheme | ThemeRegistrationAny;
export type RehypeCodeOptions = Omit<CodeToHastOptionsCommon, 'lang' | 'transformers'> & {
    /** Shiki's light and dark themes (default `github-light` and `github-dark`). */
    themes?: {
        light: Theme;
        dark: Theme;
    };
    /** Languages to load up front; the rest load when a block first names them. */
    langs?: Array<LanguageInput | BuiltinLanguage>;
    /** Transformers run on every block, before the icon and the `tab` wrapper. */
    transformers?: ShikiTransformer[];
    /** Whether a shell block with `$ ` prompts is drawn as a terminal's transcript (./terminal.ts), as it is by default. */
    terminal?: boolean;
};
/** The comment notations: `// [!code highlight]`, `[!code word:…]`, `[!code ++]` and `[!code focus]`. */
export declare const notationTransformers: () => ShikiTransformer[];
/** A bundled Shiki theme as the page's highlighter has it, for a site that paints its own from it. */
export declare function shikiTheme(name: BuiltinTheme): Promise<import("shiki").ThemeRegistrationResolved>;
/**
 * A rehype plugin that highlights every `<pre><code>` with Shiki: the GitHub themes with no default
 * colour, `plaintext` for a block with no language, the fence's `title`, `noCopy` and `lineNumbers` as props, and the language's icon.
 */
export declare function rehypeCode(options?: RehypeCodeOptions): (tree: HastNode) => Promise<void>;
export {};
