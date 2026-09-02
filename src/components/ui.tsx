import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-150 disabled:opacity-40",
        variant === "primary" && "bg-accent text-accent-fg hover:bg-fg",
        variant === "secondary" &&
          "bg-surface-2 text-fg shadow-[0_0_0_1px_rgba(236,234,228,0.12)] hover:shadow-[0_0_0_1px_rgba(236,234,228,0.22)]",
        variant === "ghost" && "text-fg hover:bg-surface-2",
        variant === "danger" && "bg-danger text-fg hover:opacity-90",
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-lg bg-surface-2 px-3 text-base text-fg shadow-[0_0_0_1px_rgba(236,234,228,0.12)] outline-none placeholder:text-faint focus:shadow-[0_0_0_1px_rgba(236,234,228,0.4)]",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium tracking-wide text-muted">{label}</span>
      {children}
    </label>
  );
}

export function Avatar({
  initials,
  tone,
  size = "md",
  photoUrl,
}: {
  initials: string;
  tone: string;
  size?: "sm" | "md" | "lg";
  photoUrl?: string | null;
}) {
  const box =
    size === "sm" ? "size-8 text-[11px]" : size === "lg" ? "size-16 text-lg" : "size-11 text-sm";
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        className={cn("inline-block shrink-0 rounded-full object-cover", box)}
      />
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-medium text-fg",
        box,
      )}
      style={{ background: tone }}
    >
      {initials}
    </span>
  );
}

export function ToneDot({ tone }: { tone: "work" | "personal" | "buffer" }) {
  return (
    <span
      className={cn(
        "inline-block size-2 rounded-full",
        tone === "work" && "bg-work",
        tone === "personal" && "bg-personal",
        tone === "buffer" && "bg-buffer",
      )}
    />
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full bg-surface-2 px-2.5 text-xs text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function statusChipClass(name?: string) {
  if (name === "Completed") return "bg-status-done/20 text-status-done";
  if (name === "In Progress") return "bg-status-prog/20 text-status-prog";
  if (name === "On Hold") return "bg-status-hold/20 text-status-hold";
  if (name === "Pending") return "bg-status-pend/20 text-status-pend";
  if (name === "Cancelled") return "bg-danger/20 text-danger";
  return "";
}
