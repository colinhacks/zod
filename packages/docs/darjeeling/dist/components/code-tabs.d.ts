import { type CodeBlockTabs } from './codeblock';
import { type ComponentProps } from 'react';
/**
 * A code-tab group (`CodeBlockTabs`, which remark-code-tab writes for consecutive blocks with a
 * `tab`). When every tab's block carries the same `title`, as `title="get_user.sql" tab="Postgres"`
 * blocks do, the file name moves to the right end of the tab strip and leaves the blocks, so the
 * group has one bar, the tabs on the left and the file on the right, instead of the strip above a
 * second bar with the name. Each block keeps its copy button, which floats over the code of a block
 * without a title. A group whose tabs carry different titles, or none (a hero of `main.ts` beside
 * the file it imports), keeps each title on its block. Every group server-renders every panel, so
 * that a reader of the HTML (a coding agent, a search engine) gets every tab's code, and a group
 * whose choice is saved (`tab-group`) shows the saved one from the first paint (./prepaint.tsx); an
 * inactive panel is hidden by style.css. A child of the group marked `aside` (a `<VariantSwitch
 * aside>`, which a site's remark plugin can add) is drawn at the right end of the strip, after the
 * file name when there is one.
 */
export declare function CodeTabs({ children, className, ...props }: ComponentProps<typeof CodeBlockTabs>): import("react").JSX.Element;
