type BrandMarkProps = {
  tone?: "light" | "dark";
  className?: string;
};

/**
 * The TaskFlow flow-stack mark. `tone` is the surface it sits on:
 * `light` paints the pine tile, `dark` keeps it translucent on deep backgrounds.
 */
const BrandMark = ({ tone = "light", className = "" }: BrandMarkProps) => {
  const tile =
    tone === "light"
      ? "bg-pine text-white"
      : "border border-white/15 bg-white/10 text-white";

  return (
    <span
      aria-hidden="true"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${tile} ${className}`}
    >
      <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
        <path
          d="M9 10.5 16 7l7 3.5-7 3.5-7-3.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M9 16.5 16 20l7-3.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M9 22 16 25.5 23 22"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
          opacity="0.55"
        />
      </svg>
    </span>
  );
};

export default BrandMark;
