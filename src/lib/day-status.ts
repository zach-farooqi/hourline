import type { DayStatus } from "@/lib/mock";

export const DAY_STATUS_OPTIONS: { id: DayStatus; label: string; hint: string; tone: string }[] = [
  { id: "working", label: "Working", hint: "Normal day", tone: "text-fg" },
  { id: "half", label: "Half day", hint: "Hours still count", tone: "text-away-half" },
  { id: "off", label: "Off", hint: "Hours stay 0", tone: "text-away-off" },
  { id: "vacation", label: "Vacation", hint: "Hours stay 0", tone: "text-away-vac" },
];

export function dayStatusOf(value?: string | null): DayStatus {
  if (value === "half" || value === "off" || value === "vacation") return value;
  return "working";
}

export function dayStatusMarkClass(status?: string | null): string {
  if (status === "working") return "bg-away-work";
  if (status === "half") return "bg-away-half";
  if (status === "off") return "bg-away-off";
  if (status === "vacation") return "bg-away-vac";
  return "";
}

export function dayStatusLabel(status?: string | null): string {
  return DAY_STATUS_OPTIONS.find((o) => o.id === dayStatusOf(status))?.label ?? "Working";
}

/** Team list status for one day. Off, vacation, and half day win over a wake time. */
export function presenceOf(bound?: { wake?: string | null; dayStatus?: string | null } | null): {
  label: string;
  tone: string;
} {
  const status = bound?.dayStatus;
  if (status === "off") return { label: "Off", tone: "text-away-off" };
  if (status === "vacation") return { label: "Vacation", tone: "text-away-vac" };
  if (status === "half") return { label: "Half day", tone: "text-away-half" };
  if (bound?.wake) return { label: "Working", tone: "text-away-work" };
  return { label: "Not started", tone: "text-muted" };
}
