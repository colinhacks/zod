import type { NavItem } from "@/lib/nav";
import type { Stars } from "@/lib/stars.server";
import { createContext, use } from "react";
import type { Tweet } from "react-tweet/api";

/** What a page's loader found at build time for the components in its Markdown. */
export type PageData = { latestPost?: NavItem; stars?: Stars; tweets?: Record<string, Tweet> };

const Data = createContext<PageData>({});

export const PageDataProvider = Data.Provider;

export const usePageData = () => use(Data);
