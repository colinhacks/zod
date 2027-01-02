import type { Tweet } from "react-tweet/api";

/** The posts pages embed, by id, kept here since X refuses to serve them to a build. */
export const tweets = {
  "1865002498332795032": {
    id_str: "1865002498332795032",
    lang: "en",
    created_at: "2024-12-06T11:57:00Z",
    text: `A simple general purpose memoizer utility for TypeScript

- lazily computes a value when accessed
- auto-caches the result by overwriting the getter
- typesafe

I use this all the time for deferring initialization or expensive operations. unlike a simple getter, there's no runtime overhead after the first invokation since the getter itself is overwritten with the memoized value.`,
    display_text_range: [0, 381],
    favorite_count: 1325,
    conversation_count: 33,
    user: {
      name: "Colin McDonnell",
      screen_name: "colinhacks",
      is_blue_verified: true,
      profile_image_url_https: "https://pbs.twimg.com/profile_images/1580243602684395520/aqyWgB1y_normal.jpg",
      profile_image_shape: "Circle",
    },
    mediaDetails: [
      {
        type: "photo",
        media_url_https: "https://pbs.twimg.com/media/GeG7hQCakAI9wkg.jpg",
        original_info: { width: 1199, height: 707 },
      },
    ],
  },
} as unknown as Record<string, Tweet>;
