/**
 * Minimal inline-HTML sanitizer for quiz texts written by administrators.
 * Everything is escaped, then a small whitelist of attribute-less inline tags
 * is restored. No attributes, no links, no scripts.
 */
const ALLOWED = ["b", "i", "u", "em", "strong", "br", "sub", "sup"];

export function sanitizeInline(input: string | null | undefined): string {
  if (!input) return "";
  const escaped = input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const tagRe = new RegExp(`&lt;(\\/?)(${ALLOWED.join("|")})\\s*\\/?&gt;`, "gi");
  return escaped.replace(tagRe, (_m, slash: string, tag: string) => `<${slash}${tag.toLowerCase()}>`).replace(/\n/g, "<br>");
}

export function stripTags(input: string | null | undefined): string {
  return (input ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}
