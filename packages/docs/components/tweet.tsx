import { usePageData } from "@/components/page-data";
import { EmbeddedTweet, TweetNotFound } from "react-tweet";

/** A post from X, fetched when the site is built; X's own box for a missing post when it couldn't be. */
export function Tweet({ id }: { id: string }) {
  const tweet = usePageData().tweets?.[id];
  return tweet ? <EmbeddedTweet tweet={tweet} /> : <TweetNotFound />;
}
