import { sanitizeInline } from "@/lib/sanitize";
import { cn } from "@/lib/utils";

/** Renders admin-authored text with a tiny whitelist of inline tags. */
export function Rich({ html, className, as: Tag = "span" }: { html: string; className?: string; as?: "span" | "p" | "div" | "h2" | "h3" }) {
  if (!html) return null;
  return <Tag className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: sanitizeInline(html) }} />;
}
