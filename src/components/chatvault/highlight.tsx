import type { ReactNode } from "react";

export function HighlightText({ text, query }: { text: string; query: string }): ReactNode {
  const needle = query.trim();
  if (!needle) return text;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "ig"));
  const lower = needle.toLocaleLowerCase();
  return parts.map((part, index) => part.toLocaleLowerCase() === lower
    ? <mark className="cv-search-match" key={`${index}-${part}`}>{part}</mark>
    : part);
}
