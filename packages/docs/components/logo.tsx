import dark from "@/assets/logo/logo-white.webp";
import light from "@/assets/logo/logo.webp";

/** The site's mark, white on the dark theme. */
export function Logo() {
  return (
    <div className="md:mb-0 md:h-7">
      <img alt="Zod logo" src={dark} width={1024} height={846} className="hidden dark:block w-8" />
      <img alt="Zod logo" src={light} width={1024} height={845} className="block dark:hidden w-8" />
    </div>
  );
}
