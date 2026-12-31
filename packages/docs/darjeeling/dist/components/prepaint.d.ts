import { CodeBlockTabs } from './codeblock';
import { type ComponentProps } from 'react';
export declare function usePrepaintReady<T extends HTMLElement>(): import("react").RefObject<T | null>;
/** The attributes a tabs root with a saved choice carries. */
export declare function prepaintMarks(groupId?: string, persist?: boolean): {};
/** `CodeBlockTabs`, marked for the head script's rules when its choice is saved. */
export declare function PrepaintCodeBlockTabs({ groupId, persist, ...props }: ComponentProps<typeof CodeBlockTabs>): import("react").JSX.Element;
