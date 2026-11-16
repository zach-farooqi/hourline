export type Role = "owner" | "admin" | "employee";
export type CategoryKind = "work" | "personal" | "break" | "travel" | "delivery" | "wake" | "sleep";

export type Person = {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  initials: string;
  tone: string;
  photoUrl?: string;
  joined: boolean;
  adminRequested?: boolean;
  deptRequested?: string;
  countInTeam?: boolean;
};

export type Category = {
  id: string;
  name: string;
  kind: CategoryKind;
  builtin: boolean;
};

export type Status = {
  id: string;
  name: string;
  builtin: boolean;
};

export type Task = {
  id: string;
  personId: string;
  date: string;
  name: string;
  categoryId: string;
  statusId: string;
  kind?: CategoryKind;
  start: string | null;
  end: string | null;
  notes: string;
  assignmentId?: string;
  editedBy?: string;
};

export type Assignment = {
  id: string;
  personId: string;
  title: string;
  department: string;
  notes: string;
  due: string | null;
  state: "open" | "started" | "done";
  groupId?: string;
  targetLabel?: string;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  at: string;
};

export type Conversation = {
  id: string;
  kind: "company" | "dm";
  title: string;
  memberIds: string[];
};

export type Notice = {
  id: string;
  personId: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  kind?: "info" | "admin_request" | "admin_decision" | "dept_request" | "dept_decision" | "assignment_start" | "assignment_done";
  relatedPersonId?: string;
};

export type DayStatus = "working" | "half" | "off" | "vacation";

export type DayBound = {
  personId: string;
  date: string;
  wake: string | null;
  sleep: string | null;
  dayStatus?: DayStatus;
  editedBy?: string;
};

export type Invite = {
  id: string;
  email: string;
  department: string;
  name: string;
};

export const COMPANY = "Pryd";
export const DESIGN_TODAY = "2026-08-24";
export const DESIGN_NOW = "17:30";
export const SPEC_DATE = "2026-08-22";

export const DEPARTMENTS = [
  "CEO",
  "HR",
  "Sales",
  "Manager",
  "Operations",
  "Marketing",
  "Finance",
];

export const PEOPLE: Person[] = [
  { id: "p-aisha", name: "Aisha Rahman", email: "aisha@arcadia.co", role: "owner", department: "CEO", initials: "AR", tone: "#4e8d88", joined: true },
  { id: "p-marcus", name: "Marcus Chen", email: "marcus@arcadia.co", role: "admin", department: "Operations", initials: "MC", tone: "#c17f5c", joined: true },
  { id: "p-priya", name: "Priya Shah", email: "priya@arcadia.co", role: "employee", department: "Sales", initials: "PS", tone: "#7a8aa0", joined: true },
  { id: "p-jordan", name: "Jordan Blake", email: "jordan@arcadia.co", role: "employee", department: "Marketing", initials: "JB", tone: "#8a7a68", joined: true, adminRequested: true },
  { id: "p-elena", name: "Elena Vos", email: "elena@arcadia.co", role: "employee", department: "Finance", initials: "EV", tone: "#6d8f7a", joined: true },
  { id: "p-sam", name: "Sam Okonkwo", email: "sam@arcadia.co", role: "employee", department: "HR", initials: "SO", tone: "#9a7560", joined: true },
  { id: "p-riley", name: "Riley Park", email: "riley@arcadia.co", role: "employee", department: "Manager", initials: "RP", tone: "#5e7f8c", joined: true },
  { id: "p-noah", name: "Noah Kim", email: "noah@arcadia.co", role: "employee", department: "Operations", initials: "NK", tone: "#8d6e7a", joined: true },
  { id: "p-camila", name: "Camila Ortiz", email: "camila@arcadia.co", role: "employee", department: "Marketing", initials: "CO", tone: "#6e8b6e", joined: true },
  { id: "p-theo", name: "Theo Marsh", email: "theo@arcadia.co", role: "employee", department: "Operations", initials: "TM", tone: "#a08060", joined: true },
  { id: "p-lea", name: "Lea Fontaine", email: "lea@arcadia.co", role: "employee", department: "Marketing", initials: "LF", tone: "#708090", joined: true },
];

export const PENDING_INVITE = {
  email: "drew@arcadia.co",
  department: "Sales",
};

export const INITIAL_INVITES: Invite[] = [
  { id: "inv-drew", email: "drew@arcadia.co", department: "Sales", name: "Drew Patel" },
];

export const CEO_ID = "p-aisha";
export const EMPLOYEE_PREVIEW_ID = "p-priya";

export const CATEGORIES: Category[] = [
  { id: "c-ops", name: "Operations", kind: "work", builtin: true },
  { id: "c-mkt", name: "Marketing", kind: "work", builtin: true },
  { id: "c-content", name: "Content Creation", kind: "work", builtin: true },
  { id: "c-video", name: "Video Production", kind: "work", builtin: true },
  { id: "c-graphics", name: "Graphics", kind: "work", builtin: true },
  { id: "c-social", name: "Social Media", kind: "work", builtin: true },
  { id: "c-cs", name: "Customer Service", kind: "work", builtin: true },
  { id: "c-bd", name: "Business Development", kind: "work", builtin: true },
  { id: "c-admin", name: "Admin", kind: "work", builtin: true },
  { id: "c-acct", name: "Accounting", kind: "work", builtin: true },
  { id: "c-personal", name: "Personal", kind: "personal", builtin: true },
  { id: "c-break", name: "Break", kind: "break", builtin: true },
  { id: "c-wake", name: "Day Started", kind: "wake", builtin: true },
  { id: "c-sleep", name: "Day Ended", kind: "sleep", builtin: true },
  { id: "c-custom", name: "Studio setup", kind: "work", builtin: false },
];

export const STATUSES: Status[] = [
  { id: "s-done", name: "Completed", builtin: true },
  { id: "s-prog", name: "In Progress", builtin: true },
  { id: "s-hold", name: "On Hold", builtin: true },
  { id: "s-pend", name: "Pending", builtin: true },
  { id: "s-cancel", name: "Cancelled", builtin: true },
  { id: "s-review", name: "In Review", builtin: false },
];

export const TASK_CATEGORIES = CATEGORIES.filter(
  (c) => c.kind !== "wake" && c.kind !== "sleep",
);

function t(
  partial: Omit<Task, "notes"> & { notes?: string },
): Task {
  return { notes: "", ...partial };
}

export const INITIAL_TASKS: Task[] = [
  t({ id: "t-spec-1", personId: CEO_ID, date: SPEC_DATE, name: "Client ops block", categoryId: "c-ops", statusId: "s-done", start: "10:00", end: "14:00" }),
  t({ id: "t-spec-2", personId: CEO_ID, date: SPEC_DATE, name: "Invoice check", categoryId: "c-admin", statusId: "s-done", start: "12:30", end: "13:00" }),
  t({ id: "t-spec-3", personId: CEO_ID, date: SPEC_DATE, name: "Campaign review", categoryId: "c-mkt", statusId: "s-done", start: "13:00", end: "15:00" }),
  t({ id: "t-spec-4", personId: CEO_ID, date: SPEC_DATE, name: "Lunch", categoryId: "c-break", statusId: "s-done", start: "13:00", end: "13:30" }),
  t({ id: "t-spec-5", personId: CEO_ID, date: SPEC_DATE, name: "Script pass", categoryId: "c-content", statusId: "s-done", start: "15:30", end: "16:00" }),

  t({ id: "t-a-1", personId: CEO_ID, date: DESIGN_TODAY, name: "Morning stretch", categoryId: "c-personal", statusId: "s-done", start: "07:45", end: "08:15" }),
  t({ id: "t-a-2", personId: CEO_ID, date: DESIGN_TODAY, name: "Client ops block", categoryId: "c-ops", statusId: "s-done", start: "10:00", end: "14:00" }),
  t({ id: "t-a-3", personId: CEO_ID, date: DESIGN_TODAY, name: "Invoice check", categoryId: "c-admin", statusId: "s-done", start: "12:30", end: "13:00" }),
  t({ id: "t-a-4", personId: CEO_ID, date: DESIGN_TODAY, name: "Campaign review", categoryId: "c-mkt", statusId: "s-done", start: "13:00", end: "15:00" }),
  t({ id: "t-a-5", personId: CEO_ID, date: DESIGN_TODAY, name: "Lunch", categoryId: "c-break", statusId: "s-done", start: "13:00", end: "13:30" }),
  t({ id: "t-a-6", personId: CEO_ID, date: DESIGN_TODAY, name: "Script pass", categoryId: "c-content", statusId: "s-done", start: "15:30", end: "16:00" }),
  t({ id: "t-a-7", personId: CEO_ID, date: DESIGN_TODAY, name: "Partner outreach", categoryId: "c-bd", statusId: "s-prog", start: "16:45", end: null, notes: "Open — counts until now" }),

  t({ id: "t-p-1", personId: EMPLOYEE_PREVIEW_ID, date: DESIGN_TODAY, name: "Pipeline calls", categoryId: "c-bd", statusId: "s-done", start: "09:00", end: "12:00" }),
  t({ id: "t-p-2", personId: EMPLOYEE_PREVIEW_ID, date: DESIGN_TODAY, name: "Lunch", categoryId: "c-break", statusId: "s-done", start: "12:00", end: "12:45" }),
  t({ id: "t-p-3", personId: EMPLOYEE_PREVIEW_ID, date: DESIGN_TODAY, name: "Proposal for Harbor", categoryId: "c-ops", statusId: "s-prog", start: "13:15", end: null, assignmentId: "as-1" }),

  t({ id: "t-m-1", personId: "p-marcus", date: DESIGN_TODAY, name: "Floor run", categoryId: "c-ops", statusId: "s-done", start: "08:30", end: "12:00" }),
  t({ id: "t-m-2", personId: "p-marcus", date: DESIGN_TODAY, name: "Vendor call", categoryId: "c-ops", statusId: "s-done", start: "13:00", end: "16:00" }),
  t({ id: "t-j-1", personId: "p-jordan", date: DESIGN_TODAY, name: "Launch calendar", categoryId: "c-mkt", statusId: "s-done", start: "09:00", end: "16:30" }),
  t({ id: "t-e-1", personId: "p-elena", date: DESIGN_TODAY, name: "Month close", categoryId: "c-acct", statusId: "s-done", start: "09:30", end: "13:00" }),
  t({ id: "t-s-1", personId: "p-sam", date: DESIGN_TODAY, name: "Interviews", categoryId: "c-admin", statusId: "s-done", start: "10:00", end: "16:00" }),
  t({ id: "t-r-1", personId: "p-riley", date: DESIGN_TODAY, name: "1:1s", categoryId: "c-admin", statusId: "s-done", start: "09:00", end: "15:30" }),
  t({ id: "t-n-1", personId: "p-noah", date: DESIGN_TODAY, name: "Fulfillment", categoryId: "c-ops", statusId: "s-done", start: "08:00", end: "13:00" }),
  t({ id: "t-c-1", personId: "p-camila", date: DESIGN_TODAY, name: "Cutdown edits", categoryId: "c-video", statusId: "s-done", start: "10:00", end: "15:30" }),
  t({ id: "t-th-1", personId: "p-theo", date: DESIGN_TODAY, name: "Ticket queue", categoryId: "c-cs", statusId: "s-prog", start: "09:00", end: null, notes: "Forgot to end — CEO can close" }),
  t({ id: "t-l-1", personId: "p-lea", date: DESIGN_TODAY, name: "Thumbnails", categoryId: "c-graphics", statusId: "s-done", start: "11:00", end: "14:00" }),
];

export const WAKES: Record<string, { date: string; wake: string; sleep: string | null }[]> = {
  [CEO_ID]: [
    { date: SPEC_DATE, wake: "08:00", sleep: "22:00" },
    { date: DESIGN_TODAY, wake: "07:45", sleep: null },
  ],
  [EMPLOYEE_PREVIEW_ID]: [{ date: DESIGN_TODAY, wake: "08:10", sleep: null }],
  "p-marcus": [{ date: DESIGN_TODAY, wake: "07:30", sleep: null }],
  "p-jordan": [{ date: DESIGN_TODAY, wake: "08:00", sleep: null }],
  "p-elena": [{ date: DESIGN_TODAY, wake: "08:45", sleep: null }],
  "p-sam": [{ date: DESIGN_TODAY, wake: "08:00", sleep: null }],
  "p-riley": [{ date: DESIGN_TODAY, wake: "07:50", sleep: null }],
  "p-noah": [{ date: DESIGN_TODAY, wake: "07:15", sleep: null }],
  "p-camila": [{ date: DESIGN_TODAY, wake: "09:00", sleep: null }],
  "p-theo": [{ date: DESIGN_TODAY, wake: "08:20", sleep: null }],
  "p-lea": [{ date: DESIGN_TODAY, wake: "10:30", sleep: null }],
};

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  { id: "as-1", personId: EMPLOYEE_PREVIEW_ID, title: "Proposal for Harbor", department: "Sales", notes: "Send draft by EOD. Pricing in the shared sheet.", due: "2026-08-24", state: "started" },
  { id: "as-2", personId: EMPLOYEE_PREVIEW_ID, title: "Follow up Northwind", department: "Sales", notes: "They asked for a 15-min recap.", due: "2026-08-25", state: "open" },
  { id: "as-3", personId: "p-jordan", title: "Q3 launch recap deck", department: "Marketing", notes: "Keep it to 8 slides.", due: "2026-08-26", state: "open" },
  { id: "as-4", personId: "p-theo", title: "Close leftover tickets", department: "Operations", notes: "Anything older than 48h.", due: null, state: "started" },
];

export const CONVERSATIONS: Conversation[] = [
  { id: "c-company", kind: "company", title: "Arcadia", memberIds: PEOPLE.map((p) => p.id) },
  ...PEOPLE.filter((p) => p.id !== CEO_ID).map((p) => ({
    id: `dm-${p.id}`,
    kind: "dm" as const,
    title: p.name,
    memberIds: [CEO_ID, p.id],
  })),
  ...PEOPLE.filter((p) => p.id !== EMPLOYEE_PREVIEW_ID && p.id !== CEO_ID).map((p) => ({
    id: `dm-priya-${p.id}`,
    kind: "dm" as const,
    title: p.name,
    memberIds: [EMPLOYEE_PREVIEW_ID, p.id],
  })),
];

export const INITIAL_MESSAGES: Message[] = [
  { id: "m1", conversationId: "c-company", senderId: "p-marcus", body: "Ops floor is clear after lunch. Flagging the Harbor handoff for Sales.", at: "11:42" },
  { id: "m2", conversationId: "c-company", senderId: CEO_ID, body: "Thanks. Priya — take Harbor in your inbox if you have not already.", at: "11:48" },
  { id: "m3", conversationId: "c-company", senderId: EMPLOYEE_PREVIEW_ID, body: "On it. Draft is open on my tracker.", at: "12:04" },
  { id: "m4", conversationId: "c-company", senderId: "p-jordan", body: "Launch calendar is locked. Need one still from Video.", at: "14:10" },
  { id: "m5", conversationId: `dm-${EMPLOYEE_PREVIEW_ID}`, senderId: CEO_ID, body: "If Harbor pushes on price, hold the line we set last week.", at: "13:02" },
  { id: "m6", conversationId: `dm-${EMPLOYEE_PREVIEW_ID}`, senderId: EMPLOYEE_PREVIEW_ID, body: "Understood. I’ll note it on the proposal.", at: "13:06" },
  { id: "m7", conversationId: "dm-p-marcus", senderId: "p-marcus", body: "Theo left an In Progress ticket open. Want me to close it or leave it for you?", at: "16:20" },
];

export const INITIAL_NOTICES: Notice[] = [
  { id: "n1", personId: CEO_ID, title: "Priya started Proposal for Harbor", body: "Started at 13:15 — row is on her tracker.", at: "13:15", read: false },
  { id: "n2", personId: CEO_ID, title: "Theo started Close leftover tickets", body: "Still in progress — no end time yet.", at: "09:02", read: false },
  { id: "n3", personId: CEO_ID, title: "Marcus completed Floor run", body: "Logged 08:30–12:00.", at: "12:00", read: true },
  { id: "n4", personId: EMPLOYEE_PREVIEW_ID, title: "Aisha assigned Proposal for Harbor", body: "Due today. Notes: send draft by EOD.", at: "09:12", read: false },
  { id: "n5", personId: EMPLOYEE_PREVIEW_ID, title: "Aisha assigned Follow up Northwind", body: "Due tomorrow.", at: "09:13", read: false },
  { id: "n6", personId: EMPLOYEE_PREVIEW_ID, title: "Reminder: Follow up Northwind", body: "Aisha sent a reminder.", at: "16:40", read: false },
  {
    id: "n7",
    personId: CEO_ID,
    title: "Jordan Blake requested Admin",
    body: "They asked from Profile. Approve to give the same company tools you have.",
    at: "16:05",
    read: false,
    kind: "admin_request",
    relatedPersonId: "p-jordan",
  },
  {
    id: "n8",
    personId: "p-marcus",
    title: "Jordan Blake requested Admin",
    body: "Admins can approve this too.",
    at: "16:05",
    read: false,
    kind: "admin_request",
    relatedPersonId: "p-jordan",
  },
];

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function statusById(id: string): Status | undefined {
  return STATUSES.find((s) => s.id === id);
}

export function personById(id: string): Person | undefined {
  return PEOPLE.find((p) => p.id === id);
}

export function kindTone(kind: CategoryKind): "work" | "personal" | "buffer" | "travel" | "delivery" {
  if (kind === "work") return "work";
  if (kind === "personal" || kind === "break") return "personal";
  if (kind === "travel") return "travel";
  if (kind === "delivery") return "delivery";
  return "buffer";
}

export function taskTone(task: Pick<Task, "kind">, category?: Pick<Category, "kind"> | null) {
  return kindTone(task.kind ?? category?.kind ?? "work");
}
