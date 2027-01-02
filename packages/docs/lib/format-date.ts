export function formatDate(value: string | Date, style: "short" | "long" = "short"): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: style === "long" ? "long" : "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
