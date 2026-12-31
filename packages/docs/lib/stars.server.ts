const API_URL = "https://api.github.com/graphql";
const ATTEMPTS = 3;

type Answer = { data: Record<string, { stargazerCount?: number } | null>; errors?: unknown };

// retries transient github failures (5xx, secondary rate limits) so one bad response doesn't fail the whole build
async function query(body: string): Promise<Answer> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
        body,
      });
      if (res.status >= 400) {
        throw new Error(`GitHub GraphQL responded ${res.status}: ${(await res.text()).slice(0, 500)}`);
      }
      const json = (await res.json()) as Answer;
      if (json.errors) {
        throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors).slice(0, 500)}`);
      }
      return json;
    } catch (err) {
      lastError = err;
      console.error(`Failed to fetch GitHub stars (attempt ${attempt}/${ATTEMPTS}):`, err);
      if (attempt < ATTEMPTS) await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
    }
  }
  throw lastError;
}

export type Stars = Record<string, number>;

const cache = new Map<string, Promise<Stars>>();

async function load(slugs: string[]): Promise<Stars> {
  const fields = slugs.map((slug, i) => {
    const [owner, name] = slug.split("/");
    return `repo${i}: repository(owner: "${owner}", name: "${name}") { stargazerCount }`;
  });
  try {
    const { data } = await query(JSON.stringify({ query: `{ ${fields.join("\n")} }` }));
    return Object.fromEntries(
      slugs.flatMap((slug, i) => {
        const count = data[`repo${i}`]?.stargazerCount;
        return typeof count === "number" ? [[slug, count]] : [];
      })
    );
  } catch {
    // dev renders "—" without a token; a production build fails so a deploy never ships a starless ecosystem page
    if (import.meta.env.PROD) throw new Error("Failed to fetch GitHub stars");
    return {};
  }
}

/** Each repository's star count, fetched once per build. */
export function fetchStars(slugs: readonly string[]): Promise<Stars> {
  const unique = [...new Set(slugs)].sort();
  const key = unique.join(" ");
  const found = cache.get(key) ?? load(unique);
  cache.set(key, found);
  return found;
}
