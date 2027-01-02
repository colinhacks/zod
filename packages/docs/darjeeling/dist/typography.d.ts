import plugin from 'tailwindcss/plugin';
type Css = {
    [key: string]: string | Css;
};
/** The rules of `.prose`, or of another class: its own declarations as they are, and each nested selector wrapped by `inWhere`. */
export declare const proseCss: (className?: string) => Css;
/**
 * The plugin. A site that wants this typography without the docs' rules on top, which style.css writes
 * for `.prose`, loads it again under a class of its own:
 *
 *   @plugin 'darjeeling/typography' { className: article; }
 */
declare const typography: ReturnType<typeof plugin.withOptions<{
    className?: string;
} | undefined>>;
export default typography;
