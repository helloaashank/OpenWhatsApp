import { cx, initials } from "@/lib/chatvault/format";

export function Mark({ size = 72 }: { size?: number }) {
  return (
    <svg className="cv-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="18" className="cv-mark-bg" />
      <path
        className="cv-mark-bubble"
        fillRule="evenodd"
        d="M32 9c-7.2 0-12 5.4-12 12.2 0 .4 0 .8.1 1.2C15.2 23.2 12 27.2 12 32.2V41c0 4.4 3.6 8 8 8h6.2L22 58.2 33.2 49H44c4.4 0 8-3.6 8-8v-8.8c0-5-3.2-9-8.1-9.8.1-.4.1-.8.1-1.2C44 14.4 39.2 9 32 9zm0 7.4c2.7 0 4.4 1.7 4.4 4v3.4h-8.8V20.4c0-2.3 1.7-4 4.4-4z"
      />
    </svg>
  );
}

export function Avatar({
  name,
  colorIndex,
  size = "md",
}: {
  name: string;
  colorIndex: number;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span className={cx("cv-avatar", size !== "md" && size, `cv-av-${colorIndex % 5}`)} aria-hidden>
      {initials(name)}
    </span>
  );
}