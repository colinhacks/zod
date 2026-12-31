import { readFile } from "node:fs/promises";
import { ImageResponse } from "@vercel/og";

// packed with this function by vercel.json
const read = (file: string) => readFile(new URL(`../${file}`, import.meta.url));

const png = async (file: string) => `data:image/png;base64,${(await read(file)).toString("base64")}`;

const assets = Promise.all([
  png("public/logo/logo.png"),
  png("public/github-white.png"),
  read("assets/fonts/noto-sans-latin-regular.ttf"),
]);

/** `/og.png?title=…&description=…`: the card every page's link preview names. */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "Zod Documentation";
  // a long title wraps to three or more lines, and the description would push the footer off the canvas
  const description = title.length > 60 ? null : searchParams.get("description");
  const [logo, github, font] = await assets;

  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "space-between",
        backgroundColor: "#0F1117",
        padding: "60px",
        color: "white",
      }}
    >
      {/* Logo in upper right corner */}
      <div tw="absolute top-[52px] right-[60px] flex items-center justify-center">
        <img width={150} height={125} alt="Zod logo" src={logo} />
      </div>

      {/* Main content, with right padding to avoid text overlapping with logo */}
      <div tw="flex flex-col w-full pr-52">
        <h1 tw="text-7xl font-bold tracking-tight text-white m-0 leading-tight">{title}</h1>
        {description ? <p tw="text-2xl text-gray-300 mt-6 max-w-4xl">{description}</p> : null}
      </div>

      {/* Bottom section with divider */}
      <div tw="flex flex-col w-full">
        <div tw="w-full h-px bg-gray-700 mb-[48px]" />
        <div tw="flex justify-between items-center w-full">
          <p> </p>
          <div tw="flex items-center">
            <img alt="GitHub logo" src={github} width={230} height={225} tw="h-10 w-10 mr-2" />
            <span tw="text-3xl font-semibold text-gray-300">colinhacks/zod</span>
          </div>
        </div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Noto Sans", data: font, weight: 700, style: "normal" }] }
  );
}
