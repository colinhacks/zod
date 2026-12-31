import { type Tweet, getTweet } from "react-tweet/api";

/** The posts from X a page embeds as `<Tweet id="…" />`, by id; one X won't give is left out. */
export async function fetchTweets(source: string): Promise<Record<string, Tweet>> {
  const ids = [...source.matchAll(/<Tweet id="(\d+)"/g)].map(([, id]) => id);
  const found = await Promise.all(
    ids.map(async (id): Promise<[string, Tweet][]> => {
      try {
        const tweet = await getTweet(id);
        return tweet ? [[id, tweet]] : [];
      } catch (err) {
        console.error(`Failed to fetch the post ${id} from X:`, err);
        return [];
      }
    })
  );
  return Object.fromEntries(found.flat());
}
