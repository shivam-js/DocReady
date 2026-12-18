interface LogoProps {
  size?: number;
}

export function Logo({ size = 32 }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          className="fill-[#183A63] dark:fill-[#5B9CF5]"
        />
        <path
          d="M16 24V19a3 3 0 0 1 3-3h5M40 16h5a3 3 0 0 1 3 3v5M48 40v5a3 3 0 0 1-3 3h-5M24 48h-5a3 3 0 0 1-3-3v-5"
          className="stroke-[#F6F3ED] dark:stroke-[#0A1019]"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect
          x="21"
          y="21"
          width="22"
          height="22"
          rx="4"
          className="fill-[#F6F3ED] dark:fill-[#0A1019]"
        />
        <path
          d="M26.5 32.5l3.8 3.8 7.6-8.2"
          className="stroke-[#15803D] dark:stroke-[#4ADE80]"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[19px] font-extrabold tracking-[-0.03em] text-[var(--ink)]">
        Doc<span className="text-[var(--accent)]">Ready</span>
      </span>
    </span>
  );
}
