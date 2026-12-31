import { InkeepModalSearchAndChat, type InkeepModalSearchAndChatProps } from "@inkeep/cxkit-react";

export default function InkeepSearchBox(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const config: InkeepModalSearchAndChatProps = {
    baseSettings: {
      apiKey: process.env.NEXT_PUBLIC_INKEEP_KEY, // required
      primaryBrandColor: "#EE63C0", // your brand color, widget color scheme is derived from this
      organizationDisplayName: "Zod",
      // ...optional settings
      colorMode: {
        sync: {
          target: document.documentElement,
          attributes: ["class"],
          isDarkMode: (attributes) => !!attributes.class?.includes("dark"),
        },
      },
    },
    modalSettings: {
      isOpen: props.open,
      onOpenChange: props.onOpenChange,
      // optional settings
    },
  };
  return <InkeepModalSearchAndChat {...config} />;
}
