export const OWNER_EMAIL = "farooqi.zaheer@gmail.com";
export const COMPANY_NAME = "Pryd";

export const DEFAULT_CATEGORIES = [
  { key: "ops", name: "Operations", kind: "work" },
  { key: "admin", name: "Admin", kind: "work" },
  { key: "mkt", name: "Marketing", kind: "work" },
  { key: "personal", name: "Personal", kind: "personal" },
  { key: "break", name: "Break", kind: "break" },
  { key: "travel", name: "Travel", kind: "travel" },
  { key: "delivery", name: "Delivery", kind: "delivery" },
] as const;

export const DEFAULT_STATUSES = [
  { key: "pend", name: "Pending" },
  { key: "prog", name: "In Progress" },
  { key: "done", name: "Completed" },
  { key: "hold", name: "On Hold" },
  { key: "cancel", name: "Cancelled" },
] as const;

export const DEFAULT_DEPARTMENTS = [
  "Leadership",
  "CEO",
  "HR",
  "Sales",
  "Manager",
  "Operations",
  "Marketing",
  "Finance",
  "Engineering",
  "Product",
  "Design",
  "Customer Success",
  "Content",
  "Legal",
  "Accounting",
  "Warehouse",
  "Business Development",
] as const;

export const TONES = ["#4e8d88", "#c4a06c", "#8a7e6a", "#6f8f7a", "#7a6f8f", "#8f6f6f"];
