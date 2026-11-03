import { create } from "zustand";
import {
  type Assignment,
  type Category,
  type CategoryKind,
  type Conversation,
  type DayBound,
  type Invite,
  type Message,
  type Notice,
  type Person,
  type Status,
  type Task,
} from "@/lib/mock";
import { todayIso, nowHm } from "@/lib/utils";
import type { HourlineSnapshot } from "@/lib/hourline-api";
import {
  addCategoryFn,
  addDepartmentFn,
  addStatusFn,
  assignWorkFn,
  bootstrapHourline,
  cancelInviteFn,
  completeAssignmentFn,
  decideAdminFn,
  decideDepartmentFn,
  deleteCategoryFn,
  deleteDepartmentFn,
  deleteStatusFn,
  deleteTaskFn,
  inviteEmployeeFn,
  markNoticesReadFn,
  promoteAdminFn,
  removeMemberFn,
  renameDepartmentFn,
  requestAdminFn,
  saveTaskFn,
  sendMessageFn,
  setBoundFn,
  setAwayRangeFn,
  setCategoryKindFn,
  renameCategoryFn,
  setCountInTeamFn,
  startAssignmentFn,
  updateProfileFn,
} from "@/lib/hourline-api";

export type RoleView = "ceo" | "employee";
export type AppTab = "today" | "dashboard" | "inbox" | "team" | "chat" | "profile";

export type { DayBound };

type DesignState = {
  hydrated: boolean;
  waitReason: string | null;
  meId: string;
  companyName: string;
  isLead: boolean;
  roleView: RoleView;
  date: string;
  ledgerSpan: "month" | "year";
  tab: AppTab;
  drillPersonId: string | null;
  assignOpen: boolean;
  inviteOpen: boolean;
  notifOpen: boolean;
  forgotOpen: boolean;
  chatId: string;
  people: Person[];
  invites: Invite[];
  tasks: Task[];
  bounds: DayBound[];
  categories: Category[];
  statuses: Status[];
  assignments: Assignment[];
  messages: Message[];
  notices: Notice[];
  conversations: Conversation[];
  departments: { id: string; name: string }[];
  hydrate: () => Promise<void>;
  applySnap: (snap: HourlineSnapshot) => void;
  setDate: (date: string) => void;
  setLedgerSpan: (span: "month" | "year") => void;
  setTab: (tab: AppTab) => void;
  setDrill: (id: string | null) => void;
  openTrackerFor: (personId: string) => void;
  setAssignOpen: (open: boolean) => void;
  setInviteOpen: (open: boolean) => void;
  setNotifOpen: (open: boolean) => void;
  setForgotOpen: (open: boolean) => void;
  setChatId: (id: string) => void;
  holdTask: (id: string) => void;
  resumeTask: (id: string) => void;
  upsertTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  setBound: (personId: string, date: string, patch: Partial<Pick<DayBound, "wake" | "sleep" | "dayStatus">>) => void;
  setAwayRange: (
    personId: string,
    start: string,
    end: string,
    dayStatus: NonNullable<DayBound["dayStatus"]>,
  ) => void;
  addCategory: (name: string, kind: CategoryKind) => string | null;
  setCategoryKind: (id: string, kind: CategoryKind) => void;
  renameCategory: (id: string, name: string) => string | null;
  deleteCategory: (id: string) => void;
  addStatus: (name: string) => string | null;
  renameStatus: (id: string, name: string) => string | null;
  deleteStatus: (id: string) => void;
  promoteAdmin: (personId: string, role?: "employee" | "admin") => void;
  removeMember: (personId: string) => void;
  setCountInTeam: (personId: string, countInTeam: boolean) => void;
  requestAdmin: () => void;
  decideAdmin: (personId: string, approve: boolean) => void;
  decideDepartment: (personId: string, approve: boolean) => void;
  inviteEmployee: (email: string, department: string, name: string) => Promise<string | null>;
  cancelInvite: (id: string) => void;
  assignWork: (input: {
    title: string;
    notes: string;
    due: string | null;
    target: "person" | "department" | "all";
    personIds?: string[];
    department?: string;
  }) => string | null;
  markNoticesRead: () => void;
  sendMessage: (body: string) => void;
  startAssignment: (id: string) => void;
  completeAssignment: (id: string) => void;
  saveProfile: (input: { name: string; department?: string; photoUrl?: string | null }) => void;
  addDepartment: (name: string) => string | null;
  renameDepartment: (id: string, name: string) => string | null;
  deleteDepartment: (id: string) => void;
};

function fromSnap(snap: HourlineSnapshot, currentChatId?: string): Partial<DesignState> {
  const me = snap.people.find((p) => p.id === snap.meId);
  const isLead = me?.role === "owner" || me?.role === "admin";
  const companyConvo = snap.conversations.find((c) => c.kind === "company");
  const keepChat =
    currentChatId && snap.conversations.some((c) => c.id === currentChatId) ? currentChatId : undefined;
  return {
    hydrated: true,
    waitReason: snap.status === "waitlisted" ? snap.waitReason ?? "Waiting for an invite." : null,
    meId: snap.meId,
    companyName: snap.companyName,
    isLead: Boolean(isLead),
    roleView: isLead ? "ceo" : "employee",
    people: snap.people,
    invites: snap.invites,
    tasks: snap.tasks,
    bounds: snap.bounds,
    categories: snap.categories,
    statuses: snap.statuses,
    assignments: snap.assignments,
    messages: snap.messages,
    notices: snap.notices,
    conversations: snap.conversations,
    departments: snap.departments,
    chatId: keepChat ?? companyConvo?.id ?? snap.conversations[0]?.id ?? "",
  };
}

export function viewerId(_role?: RoleView): string {
  return useDesignStore.getState().meId;
}

export const useDesignStore = create<DesignState>((set, get) => ({
  hydrated: false,
  waitReason: null,
  meId: "",
  companyName: "Pryd",
  isLead: false,
  roleView: "employee",
  date: todayIso(),
  ledgerSpan: "month",
  tab: "dashboard",
  drillPersonId: null,
  assignOpen: false,
  inviteOpen: false,
  notifOpen: false,
  forgotOpen: false,
  chatId: "",
  people: [],
  invites: [],
  tasks: [],
  bounds: [],
  categories: [],
  statuses: [],
  assignments: [],
  messages: [],
  notices: [],
  conversations: [],
  departments: [],
  applySnap: (snap) => set(fromSnap(snap, get().chatId)),
  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const snap = await bootstrapHourline();
      get().applySnap(snap);
    } catch {
      set({ hydrated: true, waitReason: "Sign in to continue." });
    }
  },
  setDate: (date) => set({ date }),
  setLedgerSpan: (ledgerSpan) => set({ ledgerSpan }),
  setTab: (tab) =>
    set({
      tab,
      drillPersonId:
        tab === "today" || tab === "dashboard" || tab === "inbox" ? get().drillPersonId : null,
    }),
  setDrill: (id) =>
    set({
      drillPersonId: id,
      tab: id ? "dashboard" : "team",
    }),
  openTrackerFor: (personId) =>
    set({
      drillPersonId: personId === get().meId ? null : personId,
      tab: "today",
    }),
  setAssignOpen: (open) => set({ assignOpen: open }),
  setInviteOpen: (open) => set({ inviteOpen: open }),
  setNotifOpen: (open) => set({ notifOpen: open }),
  setForgotOpen: (open) => set({ forgotOpen: open }),
  setChatId: (id) => set({ chatId: id, tab: "chat" }),
  holdTask: (id) => {
    const now = nowHm();
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const hold = get().statuses.find((s) => s.name === "On Hold")?.id ?? task.statusId;
    const next = { ...task, end: now, statusId: hold };
    set({ tasks: get().tasks.map((t) => (t.id === id ? next : t)) });
    void saveTaskFn({ data: next }).then((snap) => get().applySnap(snap));
  },
  resumeTask: (taskId) => {
    const now = nowHm();
    const src = get().tasks.find((task) => task.id === taskId);
    if (!src) return;
    const prog = get().statuses.find((s) => s.name === "In Progress")?.id ?? src.statusId;
    const next: Task = {
      ...src,
      id: crypto.randomUUID(),
      start: now,
      end: null,
      statusId: prog,
    };
    set({ tasks: [...get().tasks, next] });
    void saveTaskFn({ data: next }).then((snap) => get().applySnap(snap));
  },
  upsertTask: (task) => {
    const exists = get().tasks.some((t) => t.id === task.id);
    set({
      tasks: exists ? get().tasks.map((t) => (t.id === task.id ? task : t)) : [...get().tasks, task],
    });
    void saveTaskFn({ data: task }).then((snap) => get().applySnap(snap));
  },
  deleteTask: (id) => {
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
    void deleteTaskFn({ data: id }).then((snap) => get().applySnap(snap));
  },
  setBound: (personId, date, patch) => {
    const idx = get().bounds.findIndex((b) => b.personId === personId && b.date === date);
    const nextBounds: DayBound[] =
      idx === -1
        ? [...get().bounds, { personId, date, wake: null, sleep: null, dayStatus: "working", ...patch }]
        : get().bounds.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    let tasks = get().tasks;
    if (patch.sleep) {
      const done = get().statuses.find((s) => s.name === "Completed")?.id;
      tasks = tasks.map((t) => {
        if (t.personId !== personId || t.date !== date) return t;
        const prog = get().statuses.find((s) => s.name === "In Progress")?.id;
        if (t.statusId !== prog) return t;
        return { ...t, end: patch.sleep ?? t.end, statusId: done ?? t.statusId };
      });
    }
    set({ bounds: nextBounds, tasks });
    void setBoundFn({ data: { personId, date, ...patch } }).then((snap) => get().applySnap(snap));
  },
  setAwayRange: (personId, start, end, dayStatus) => {
    const a = start <= end ? start : end;
    const b = start <= end ? end : start;
    const dates: string[] = [];
    const cursor = new Date(`${a}T12:00:00`);
    const last = new Date(`${b}T12:00:00`);
    while (cursor <= last) {
      dates.push(
        `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`,
      );
      cursor.setDate(cursor.getDate() + 1);
    }
    set({
      bounds: dates.reduce((list: DayBound[], date) => {
        const idx = list.findIndex((x) => x.personId === personId && x.date === date);
        if (idx === -1) {
          return [...list, { personId, date, wake: null, sleep: null, dayStatus }];
        }
        return list.map((x, i) => (i === idx ? { ...x, dayStatus } : x));
      }, get().bounds),
    });
    void setAwayRangeFn({ data: { personId, start: a, end: b, dayStatus } }).then((snap) =>
      get().applySnap(snap),
    );
  },
  addCategory: (name, kind) => {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a name.";
    if (kind === "wake" || kind === "sleep") return "That kind is reserved.";
    if (get().categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      return "That name is already used.";
    }
    const id = crypto.randomUUID();
    set({
      categories: [...get().categories, { id, name: trimmed, kind, builtin: false }],
    });
    void addCategoryFn({ data: { id, name: trimmed, kind } }).then((snap) => get().applySnap(snap));
    return null;
  },
  setCategoryKind: (id, kind) => {
    if (kind === "wake" || kind === "sleep") return;
    set({
      categories: get().categories.map((c) => (c.id === id ? { ...c, kind } : c)),
    });
    void setCategoryKindFn({ data: { id, kind } }).then((snap) => get().applySnap(snap));
  },
  renameCategory: (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a name.";
    const cat = get().categories.find((c) => c.id === id);
    if (!cat || cat.builtin) return "Built-in categories stay as they are.";
    if (
      get().categories.some(
        (c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      return "That name is already used.";
    }
    set({
      categories: get().categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
    });
    void renameCategoryFn({ data: { id, name: trimmed } }).then((snap) => get().applySnap(snap));
    return null;
  },
  deleteCategory: (id) => {
    void deleteCategoryFn({ data: id }).then((snap) => get().applySnap(snap));
  },
  addStatus: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a name.";
    if (get().statuses.some((st) => st.name.toLowerCase() === trimmed.toLowerCase())) {
      return "Do not duplicate a built-in name.";
    }
    void addStatusFn({ data: trimmed }).then((snap) => get().applySnap(snap));
    return null;
  },
  renameStatus: () => "Rename in a later update — add a new status for now.",
  deleteStatus: (id) => {
    void deleteStatusFn({ data: id }).then((snap) => get().applySnap(snap));
  },
  promoteAdmin: (personId, role = "admin") => {
    void promoteAdminFn({ data: { personId, role } }).then((snap) => get().applySnap(snap));
  },
  removeMember: (personId) => {
    void removeMemberFn({ data: personId }).then((snap) => get().applySnap(snap));
  },
  setCountInTeam: (personId, countInTeam) => {
    void setCountInTeamFn({ data: { personId, countInTeam } }).then((snap) => get().applySnap(snap));
  },
  requestAdmin: () => {
    void requestAdminFn().then((snap) => get().applySnap(snap));
  },
  decideAdmin: (personId, approve) => {
    void decideAdminFn({ data: { personId, approve } }).then((snap) => get().applySnap(snap));
  },
  decideDepartment: (personId, approve) => {
    void decideDepartmentFn({ data: { personId, approve } }).then((snap) => get().applySnap(snap));
  },
  inviteEmployee: async (email, department, name) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) return "Enter a valid email.";
    if (!department) return "Pick a department.";
    const snap = await inviteEmployeeFn({ data: { email: trimmedEmail, department, name } });
    get().applySnap(snap);
    if (snap.lastMail?.reason === "already-member") {
      return "That person already joined Pryd.";
    }
    if (snap.lastMail?.reason === "name-updated") {
      return "They already joined. Display name on their profile is updated.";
    }
    if (snap.lastMail && !snap.lastMail.sent) {
      if (snap.lastMail.reason === "no-key") {
        return "Invite is saved on Team, but email is not connected yet. Copy the join link below and send it yourself.";
      }
      return snap.lastMail.detail
        ? `Invite is saved. Email failed: ${snap.lastMail.detail}`
        : "Invite is saved on Team, but the email provider rejected it. Copy the join link and send it yourself.";
    }
    return null;
  },
  cancelInvite: (id) => {
    void cancelInviteFn({ data: id }).then((snap) => get().applySnap(snap));
  },
  assignWork: (input) => {
    const title = input.title.trim();
    if (!title) return "Add a title.";
    void assignWorkFn({ data: input }).then((snap) => get().applySnap(snap));
    set({ assignOpen: false });
    return null;
  },
  markNoticesRead: () => {
    void markNoticesReadFn().then((snap) => get().applySnap(snap));
  },
  sendMessage: (body) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    void sendMessageFn({ data: { conversationId: get().chatId, body: trimmed } }).then((snap) =>
      get().applySnap(snap),
    );
  },
  startAssignment: (id) => {
    const asg = get().assignments.find((a) => a.id === id);
    void startAssignmentFn({ data: { id, date: get().date || todayIso(), start: nowHm() } }).then(
      (snap) => {
        get().applySnap(snap);
        set({
          tab: "today",
          drillPersonId: asg && asg.personId !== get().meId ? asg.personId : get().drillPersonId,
        });
      },
    );
  },
  completeAssignment: (id) => {
    void completeAssignmentFn({ data: { id, end: nowHm() } }).then((snap) => get().applySnap(snap));
  },
  saveProfile: (input) => {
    const me = get().meId;
    const self = get().people.find((p) => p.id === me);
    const isLead = self?.role === "owner" || self?.role === "admin";
    const nextDept = input.department ?? self?.department;
    set({
      people: get().people.map((p) =>
        p.id === me
          ? {
              ...p,
              name: input.name.trim() || p.name,
              department: isLead ? (nextDept ?? p.department) : p.department,
              deptRequested:
                !isLead && nextDept && nextDept !== p.department ? nextDept : isLead ? undefined : p.deptRequested,
              initials: (input.name.trim() || p.name)
                .split(/\s+/)
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase(),
            }
          : p,
      ),
    });
    void updateProfileFn({ data: input }).then((snap) => get().applySnap(snap));
  },
  addDepartment: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a department name.";
    if (get().departments.some((d) => d.name.toLowerCase() === trimmed.toLowerCase())) {
      return "That department already exists.";
    }
    void addDepartmentFn({ data: trimmed }).then((snap) => get().applySnap(snap));
    return null;
  },
  renameDepartment: (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a department name.";
    void renameDepartmentFn({ data: { id, name: trimmed } }).then((snap) => get().applySnap(snap));
    return null;
  },
  deleteDepartment: (id) => {
    if (get().departments.length <= 1) return;
    void deleteDepartmentFn({ data: id }).then((snap) => get().applySnap(snap));
  },
}));
