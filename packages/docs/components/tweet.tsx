import { tweets } from "@/lib/tweets";
import type { ComponentProps } from "react";
import { EmbeddedTweet } from "react-tweet";

type Post = ComponentProps<typeof EmbeddedTweet>["tweet"];

/** A post from X, drawn from its copy in lib/tweets.ts. */
export function Tweet({ id }: { id: string }) {
  const tweet = (tweets as Record<string, unknown>)[id];
  if (!tweet) throw new Error(`lib/tweets.ts has no post ${id}`);
  return <EmbeddedTweet tweet={tweet as Post} />;
}
