import { cn } from "@/lib/utils";

export function Wordmark({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-fg", className)}>
      <svg
        viewBox="0 0 32 32"
        className={cn(
          size === "sm" && "size-6",
          size === "md" && "size-8",
          size === "lg" && "size-10",
        )}
        aria-hidden
      >
        <rect width="32" height="32" rx="8" fill="#1c1d18" />
        <rect x="5" y="15" width="22" height="2" rx="1" fill="#eceae4" />
        <rect x="11" y="11" width="2" height="10" rx="1" fill="#eceae4" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-medium uppercase tracking-[0.22em] text-faint",
            size === "sm" && "text-[8px]",
            size === "md" && "text-[9px]",
            size === "lg" && "text-[11px]",
          )}
        >
          Pryd
        </span>
        <span
          className={cn(
            "font-display font-medium tracking-tight",
            size === "sm" && "text-lg",
            size === "md" && "text-xl",
            size === "lg" && "text-3xl",
          )}
        >
          Hourline
        </span>
      </span>
    </span>
  );
}
