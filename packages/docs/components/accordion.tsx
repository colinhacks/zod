import { Accordion, Accordions as AnyAccordions } from "darjeeling/components";
import type { ComponentProps } from "react";

/** A list of items that opens one at a time unless a page asks for `type="multiple"`. */
export const Accordions = (props: ComponentProps<typeof AnyAccordions>) => <AnyAccordions type="single" {...props} />;

export { Accordion };
