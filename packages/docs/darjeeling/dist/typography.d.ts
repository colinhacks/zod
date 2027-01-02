type Css = {
    [key: string]: string | Css;
};
/** The rules of `.prose`: its own declarations as they are, and each nested selector wrapped by `inWhere`. */
export declare const proseCss: () => Css;
declare const _default: import("tailwindcss/plugin").PluginWithConfig;
export default _default;
