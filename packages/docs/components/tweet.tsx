import { tweets } from "@/lib/tweets";
import { useSyncExternalStore } from "react";
import { EmbeddedTweet } from "react-tweet";

const never = () => () => {};

/** A post from X, drawn from its copy in lib/tweets.ts. */
export function Tweet({ id }: { id: string }) {
  const tweet = tweets[id];
  if (!tweet) throw new Error(`lib/tweets.ts has no post ${id}`);

  // the embed prints local time, so hydration reads the built page's UTC time as local first
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const created_at = hydrated ? tweet.created_at : tweet.created_at.replace("Z", "");
  return <EmbeddedTweet tweet={{ ...tweet, created_at }} />;
}
