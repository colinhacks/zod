import { type Prepared } from '../search/engine';
/** The site's index, fetched and read once. A fetch that failed is made again the next time. */
export declare function loadIndex(url: string): Promise<Prepared>;
export default function Search({ open, onOpenChange }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}): import("react").JSX.Element;
