import { createServerFn } from "@tanstack/react-start";
import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { getSql, type Sql } from "@/lib/db";
import { inviteEmail, resetEmail, sendMail } from "@/lib/mail";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  COMPANY_NAME,
  DEFAULT_CATEGORIES,
  DEFAULT_DEPARTMENTS,
  DEFAULT_STATUSES,
  OWNER_EMAIL,
  TONES,
} from "@/lib/hourline-config";
import type {
  Assignment,
  Category,
  CategoryKind,
  Conversation,
  DayBound,
  Invite,
  Message,
  Notice,
  Person,
  Status,
  Task,
} from "@/lib/mock";

export type HourlineSnapshot = {
  status: "ok" | "waitlisted";
  waitReason?: string;
  meId: string;
  companyName: string;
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
  lastMail?: { sent: boolean; reason?: string; email?: string; detail?: string };
};

type MemberRow = {
  user_id: string;
  company_id: string;
  email: string;
  name: string;
  role: Person["role"];
  department: string;
  initials: string;
  tone: string;
  photo_url: string | null;
  admin_requested: boolean;
  dept_requested?: string | null;
  count_in_team?: boolean;
};

function nid() {
  return crypto.randomUUID();
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function isLead(role: Person["role"]) {
  return role === "owner" || role === "admin";
}

async function notifyLeadsExcept(
  sql: Sql,
  companyId: string,
  exceptUserId: string,
  title: string,
  body: string,
  kind: "assignment_start" | "assignment_done",
  relatedPersonId: string,
) {
  const leads = await sql<{ user_id: string }>`
    select user_id from members where company_id = ${companyId} and role in ('owner','admin')
  `;
  for (const lead of leads) {
    if (lead.user_id === exceptUserId) continue;
    await sql`
      insert into notices (id, person_id, title, body, kind, related_person_id)
      values (${nid()}, ${lead.user_id}, ${title}, ${body}, ${kind}, ${relatedPersonId})
    `;
  }
}

async function authUser(sql: Sql, userId: string) {
  const rows = await sql<{ id: string; name: string; email: string; image: string | null }>`
    select id, name, email, image from "user" where id = ${userId}
  `;
  return rows[0] ?? null;
}

async function seedCompany(sql: Sql, userId: string, email: string, name: string, image: string | null) {
  const companyId = nid();
  const convoId = `c-company-${companyId.slice(0, 8)}`;
  await sql`insert into companies (id, name, owner_email) values (${companyId}, ${COMPANY_NAME}, ${email.toLowerCase()})`;
  await sql`
    insert into members (user_id, company_id, email, name, role, department, initials, tone, photo_url)
    values (
      ${userId}, ${companyId}, ${email.toLowerCase()}, ${name || "Owner"},
      ${"owner"}, ${"CEO"}, ${initialsOf(name || "Owner")}, ${TONES[0]}, ${image}
    )
  `;
  for (const cat of DEFAULT_CATEGORIES) {
    await sql`
      insert into categories (id, company_id, name, kind, builtin)
      values (${`${companyId}:${cat.key}`}, ${companyId}, ${cat.name}, ${cat.kind}, ${true})
    `;
  }
  for (const st of DEFAULT_STATUSES) {
    await sql`
      insert into statuses (id, company_id, name, builtin)
      values (${`${companyId}:${st.key}`}, ${companyId}, ${st.name}, ${true})
    `;
  }
  for (const name of DEFAULT_DEPARTMENTS) {
    await sql`insert into departments (id, company_id, name) values (${nid()}, ${companyId}, ${name})`;
  }
  await sql`insert into conversations (id, company_id, kind, title) values (${convoId}, ${companyId}, ${"company"}, ${COMPANY_NAME})`;
  await sql`insert into conversation_members (conversation_id, user_id) values (${convoId}, ${userId})`;
}

async function joinFromInvite(
  sql: Sql,
  userId: string,
  email: string,
  name: string,
  image: string | null,
  invite: { id: string; company_id: string; name: string; department: string },
) {
  const invited = invite.name.trim();
  const display = invited || name.trim() || email.split("@")[0];
  const count = await sql<{ n: number }>`select count(*)::int as n from members where company_id = ${invite.company_id}`;
  const tone = TONES[(count[0]?.n ?? 0) % TONES.length];
  await sql`
    insert into members (user_id, company_id, email, name, role, department, initials, tone, photo_url)
    values (
      ${userId}, ${invite.company_id}, ${email.toLowerCase()}, ${display},
      ${"employee"}, ${invite.department}, ${initialsOf(display)}, ${tone}, ${image}
    )
  `;
  await sql`delete from invites where id = ${invite.id}`;
  const companyConvo = await sql<{ id: string }>`
    select id from conversations where company_id = ${invite.company_id} and kind = 'company' limit 1
  `;
  if (companyConvo[0]) {
    await sql`insert into conversation_members (conversation_id, user_id) values (${companyConvo[0].id}, ${userId}) on conflict do nothing`;
  }
  const others = await sql<{ user_id: string; name: string }>`
    select user_id, name from members where company_id = ${invite.company_id} and user_id <> ${userId}
  `;
  for (const other of others) {
    const dmId = `dm-${[userId, other.user_id].sort().join("-").slice(0, 80)}`;
    await sql`insert into conversations (id, company_id, kind, title) values (${dmId}, ${invite.company_id}, ${"dm"}, ${other.name}) on conflict do nothing`;
    await sql`insert into conversation_members (conversation_id, user_id) values (${dmId}, ${userId}) on conflict do nothing`;
    await sql`insert into conversation_members (conversation_id, user_id) values (${dmId}, ${other.user_id}) on conflict do nothing`;
  }
}

async function ensureMember(sql: Sql, userId: string): Promise<MemberRow | { wait: string }> {
  const existing = await sql<MemberRow>`select * from members where user_id = ${userId}`;
  if (existing[0]) return existing[0];
  const user = await authUser(sql, userId);
  if (!user?.email) return { wait: "Your account has no email. Use Google or email sign-in." };
  const email = user.email.toLowerCase();
  const name = user.name || email.split("@")[0];
  const company = (await sql<{ id: string }>`select id from companies limit 1`)[0];
  if (!company) {
    if (email !== OWNER_EMAIL.toLowerCase()) {
      return {
        wait: `Pryd is not open yet. Sign in as ${OWNER_EMAIL} (Owner) to create the company, then invite the team.`,
      };
    }
    await seedCompany(sql, userId, email, name, user.image);
    const created = await sql<MemberRow>`select * from members where user_id = ${userId}`;
    return created[0];
  }
  const invite = (
    await sql<{ id: string; company_id: string; name: string; department: string }>`
      select id, company_id, name, department from invites where lower(email) = ${email} and company_id = ${company.id} limit 1
    `
  )[0];
  if (!invite) {
    return { wait: "Ask an Owner or Admin at Pryd to invite this email." };
  }
  await joinFromInvite(sql, userId, email, name, user.image, invite);
  const joined = await sql<MemberRow>`select * from members where user_id = ${userId}`;
  return joined[0];
}

function emptySnapshot(meId: string, reason: string): HourlineSnapshot {
  return {
    status: "waitlisted",
    waitReason: reason,
    meId,
    companyName: COMPANY_NAME,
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
  };
}

async function ensureDepartments(sql: Sql, companyId: string) {
  const existing = await sql<{ id: string; name: string }>`
    select id, name from departments where company_id = ${companyId} order by name
  `;
  if (existing.length) return existing;
  for (const name of DEFAULT_DEPARTMENTS) {
    await sql`insert into departments (id, company_id, name) values (${nid()}, ${companyId}, ${name})`;
  }
  return sql<{ id: string; name: string }>`
    select id, name from departments where company_id = ${companyId} order by name
  `;
}

async function loadSnapshot(sql: Sql, member: MemberRow): Promise<HourlineSnapshot> {
  await sql`alter table members add column if not exists count_in_team boolean not null default true`;
  await sql`alter table tasks add column if not exists kind text`;
  await sql`alter table tasks add column if not exists edited_by text`;
  await sql`alter table day_bounds add column if not exists edited_by text`;
  await sql`alter table day_bounds add column if not exists day_status text not null default 'working'`;
  for (const def of DEFAULT_CATEGORIES) {
    await sql`
      update categories set kind = ${def.kind}
      where company_id = ${member.company_id} and name = ${def.name}
    `;
  }
  await sql`
    update categories set kind = 'work'
    where company_id = ${member.company_id}
      and lower(name) not in ('personal', 'break', 'travel', 'delivery')
      and kind in ('personal', 'break')
  `;
  await sql`
    insert into categories (id, company_id, name, kind, builtin)
    select ${`${member.company_id}:travel`}, ${member.company_id}, ${"Travel"}, ${"travel"}, ${true}
    where not exists (
      select 1 from categories where company_id = ${member.company_id} and kind = 'travel'
    )
  `;
  await sql`
    insert into categories (id, company_id, name, kind, builtin)
    select ${`${member.company_id}:delivery`}, ${member.company_id}, ${"Delivery"}, ${"delivery"}, ${true}
    where not exists (
      select 1 from categories where company_id = ${member.company_id} and kind = 'delivery'
    )
  `;
  await sql`
    delete from notices
    where person_id in (select user_id from members where company_id = ${member.company_id})
      and (kind is null or kind not in ('admin_request', 'admin_decision', 'dept_request', 'dept_decision', 'assignment_start', 'assignment_done'))
  `;
  const lead = isLead(member.role);
  const peopleRows = await sql<MemberRow>`
    select user_id, company_id, email, name, role, department, initials, tone, admin_requested, dept_requested, count_in_team
    from members where company_id = ${member.company_id} order by name
  `;
  const people: Person[] = peopleRows.map((p) => ({
    id: p.user_id,
    name: p.name,
    email: p.email,
    role: p.role,
    department: p.department,
    initials: p.initials,
    tone: p.tone,
    joined: true,
    adminRequested: p.admin_requested,
    deptRequested: p.dept_requested || undefined,
    countInTeam: p.count_in_team !== false,
  }));
  const ids = people.map((p) => p.id);
  const taskRows = lead
    ? await sql<{
        id: string;
        person_id: string;
        date: string;
        name: string;
        category_id: string;
        status_id: string;
        start_hm: string | null;
        end_hm: string | null;
        notes: string;
        assignment_id: string | null;
        kind: string | null;
        edited_by: string | null;
      }>`select * from tasks where person_id in (select user_id from members where company_id = ${member.company_id})`
    : await sql<{
        id: string;
        person_id: string;
        date: string;
        name: string;
        category_id: string;
        status_id: string;
        start_hm: string | null;
        end_hm: string | null;
        notes: string;
        assignment_id: string | null;
        kind: string | null;
        edited_by: string | null;
      }>`select * from tasks where person_id = ${member.user_id}`;
  const boundRows = lead
    ? await sql<{ person_id: string; date: string; wake: string | null; sleep: string | null; edited_by: string | null; day_status: string | null }>`
        select * from day_bounds where person_id in (select user_id from members where company_id = ${member.company_id})
      `
    : await sql<{ person_id: string; date: string; wake: string | null; sleep: string | null; edited_by: string | null; day_status: string | null }>`
        select * from day_bounds where person_id = ${member.user_id}
      `;
  const catRows = await sql<Category>`select id, name, kind, builtin from categories where company_id = ${member.company_id}`;
  const statusRows = await sql<Status>`select id, name, builtin from statuses where company_id = ${member.company_id}`;
  const asgRows = lead
    ? await sql<Assignment & { person_id: string; target_label: string | null; group_id: string | null }>`
        select id, person_id, title, department, notes, due, state, group_id, target_label
        from assignments where company_id = ${member.company_id}
      `
    : await sql<Assignment & { person_id: string; target_label: string | null; group_id: string | null }>`
        select id, person_id, title, department, notes, due, state, group_id, target_label
        from assignments where person_id = ${member.user_id}
      `;
  const noticeRows = await sql<{
    id: string;
    person_id: string;
    title: string;
    body: string;
    at: string;
    read: boolean;
    kind: Notice["kind"];
    related_person_id: string | null;
  }>`
    select id, person_id, title, body, to_char(at, 'HH24:MI') as at, read, kind, related_person_id
    from notices
    where person_id = ${member.user_id}
      and kind in ('admin_request', 'admin_decision', 'dept_request', 'dept_decision', 'assignment_start', 'assignment_done')
    order by at desc
  `;
  const inviteRows = lead
    ? await sql<Invite>`select id, email, name, department from invites where company_id = ${member.company_id}`
    : [];
  const departments = await ensureDepartments(sql, member.company_id);

  return {
    status: "ok",
    meId: member.user_id,
    companyName: COMPANY_NAME,
    people,
    invites: inviteRows,
    tasks: taskRows.map((t) => ({
      id: t.id,
      personId: t.person_id,
      date: String(t.date),
      name: t.name,
      categoryId: t.category_id,
      statusId: t.status_id,
      kind: t.kind === "personal" || t.kind === "break" || t.kind === "work" || t.kind === "travel" || t.kind === "delivery" ? t.kind : undefined,
      start: t.start_hm,
      end: t.end_hm,
      notes: t.notes,
      assignmentId: t.assignment_id ?? undefined,
      editedBy: t.edited_by || undefined,
    })),
    bounds: boundRows.map((b) => ({
      personId: b.person_id,
      date: String(b.date),
      wake: b.wake,
      sleep: b.sleep,
      dayStatus: (b.day_status as DayBound["dayStatus"]) || "working",
      editedBy: b.edited_by || undefined,
    })),
    categories: catRows,
    statuses: statusRows,
    assignments: asgRows.map((a) => ({
      id: a.id,
      personId: a.person_id,
      title: a.title,
      department: a.department,
      notes: a.notes,
      due: a.due,
      state: a.state,
      groupId: a.group_id ?? undefined,
      targetLabel: a.target_label ?? undefined,
    })),
    messages: [],
    notices: noticeRows.map((n) => ({
      id: n.id,
      personId: n.person_id,
      title: n.title,
      body: n.body,
      at: n.at,
      read: n.read,
      kind: n.kind,
      relatedPersonId: n.related_person_id ?? undefined,
    })),
    conversations: [],
    departments,
  };
}

async function forUser(userId: string) {
  const sql = await getSql();
  const member = await ensureMember(sql, userId);
  if ("wait" in member) return { sql, snap: emptySnapshot(userId, member.wait) };
  return { sql, member, snap: await loadSnapshot(sql, member) };
}

export const bootstrapHourline = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    const member = await ensureMember(sql, context.userId);
    if ("wait" in member) return emptySnapshot(context.userId, member.wait);
    await sql`
      delete from notices
      where person_id = ${member.user_id}
        and read = true
        and kind in ('admin_decision', 'dept_decision', 'assignment_start', 'assignment_done')
    `;
    return loadSnapshot(sql, member);
  });

export const saveTaskFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((task: Task) => task)
  .handler(async ({ context, data: task }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    if (!isLead(member.role) && task.personId !== member.user_id) return snap;
    const ids = (await sql<{ user_id: string }>`select user_id from members where company_id = ${member.company_id}`).map(
      (r) => r.user_id,
    );
    if (!ids.includes(task.personId)) return snap;
    const taskKind =
      task.kind === "work" || task.kind === "personal" || task.kind === "break" || task.kind === "travel" || task.kind === "delivery" ? task.kind : null;
    const editedBy = task.personId !== member.user_id ? member.name : null;
    await sql`
      insert into tasks (id, person_id, date, name, category_id, status_id, start_hm, end_hm, notes, assignment_id, kind, edited_by)
      values (
        ${task.id}, ${task.personId}, ${task.date}, ${task.name}, ${task.categoryId}, ${task.statusId},
        ${task.start}, ${task.end}, ${task.notes ?? ""}, ${task.assignmentId ?? null}, ${taskKind}, ${editedBy}
      )
      on conflict (id) do update set
        name = excluded.name,
        category_id = excluded.category_id,
        status_id = excluded.status_id,
        start_hm = excluded.start_hm,
        end_hm = excluded.end_hm,
        notes = excluded.notes,
        date = excluded.date,
        kind = excluded.kind,
        edited_by = excluded.edited_by
    `;
    if (task.end) {
      const linked = (
        await sql<{ assignment_id: string | null; title: string | null }>`
          select t.assignment_id, a.title
          from tasks t
          left join assignments a on a.id = t.assignment_id
          where t.id = ${task.id}
        `
      )[0];
      if (linked?.assignment_id) {
        const prior = (
          await sql<{ state: string }>`select state from assignments where id = ${linked.assignment_id}`
        )[0];
        if (prior && prior.state !== "done") {
          await sql`update assignments set state = 'done' where id = ${linked.assignment_id}`;
          await notifyLeadsExcept(
            sql,
            member.company_id,
            member.user_id,
            `${member.name} completed ${linked.title ?? task.name}`,
            "Ended on their tracker.",
            "assignment_done",
            task.personId,
          );
        }
      }
    }
    return loadSnapshot(sql, member);
  });

export const deleteTaskFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data: id }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    if (isLead(member.role)) {
      await sql`delete from tasks where id = ${id} and person_id in (select user_id from members where company_id = ${member.company_id})`;
    } else {
      await sql`delete from tasks where id = ${id} and person_id = ${member.user_id}`;
    }
    return loadSnapshot(sql, member);
  });

export const setBoundFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: {
      personId: string;
      date: string;
      wake?: string | null;
      sleep?: string | null;
      dayStatus?: DayBound["dayStatus"];
    }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    if (!isLead(member.role) && data.personId !== member.user_id) return snap;
    const cur = (
      await sql<{ wake: string | null; sleep: string | null; day_status: string | null }>`
        select wake, sleep, day_status from day_bounds where person_id = ${data.personId} and date = ${data.date}
      `
    )[0];
    const wake = data.wake !== undefined ? data.wake : (cur?.wake ?? null);
    const sleep = data.sleep !== undefined ? data.sleep : (cur?.sleep ?? null);
    const dayStatus = data.dayStatus !== undefined ? data.dayStatus : (cur?.day_status ?? "working");
    const editedBy = data.personId !== member.user_id ? member.name : null;
    await sql`
      insert into day_bounds (person_id, date, wake, sleep, day_status, edited_by)
      values (${data.personId}, ${data.date}, ${wake}, ${sleep}, ${dayStatus}, ${editedBy})
      on conflict (person_id, date) do update set
        wake = excluded.wake,
        sleep = excluded.sleep,
        day_status = excluded.day_status,
        edited_by = excluded.edited_by
    `;
    if (sleep) {
      const done = `${member.company_id}:done`;
      await sql`
        update tasks set end_hm = ${sleep}, status_id = ${done}
        where person_id = ${data.personId} and date = ${data.date} and end_hm is null
          and status_id = ${`${member.company_id}:prog`}
      `;
    }
    return loadSnapshot(sql, member);
  });

export const setAwayRangeFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { personId: string; start: string; end: string; dayStatus: NonNullable<DayBound["dayStatus"]> }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    if (!isLead(member.role) && data.personId !== member.user_id) return snap;
    const a = data.start <= data.end ? data.start : data.end;
    const b = data.start <= data.end ? data.end : data.start;
    const dates: string[] = [];
    const cursor = new Date(`${a}T12:00:00`);
    const last = new Date(`${b}T12:00:00`);
    while (cursor <= last) {
      dates.push(
        `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`,
      );
      cursor.setDate(cursor.getDate() + 1);
    }
    const editedBy = data.personId !== member.user_id ? member.name : null;
    for (const date of dates.slice(0, 62)) {
      await sql`
        insert into day_bounds (person_id, date, wake, sleep, day_status, edited_by)
        values (${data.personId}, ${date}, ${null}, ${null}, ${data.dayStatus}, ${editedBy})
        on conflict (person_id, date) do update set
          day_status = excluded.day_status,
          edited_by = excluded.edited_by
      `;
    }
    return loadSnapshot(sql, member);
  });

export const inviteEmployeeFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { email: string; department: string; name: string }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const email = data.email.trim().toLowerCase();
    if (!email.includes("@")) return snap;
    const exists = await sql<{ n: number }>`
      select count(*)::int as n from members where company_id = ${member.company_id} and lower(email) = ${email}
    `;
    const pending = await sql<{ n: number }>`
      select count(*)::int as n from invites where company_id = ${member.company_id} and lower(email) = ${email}
    `;
    if ((exists[0]?.n ?? 0) > 0) {
      const label = data.name.trim();
      if (label) {
        await sql`
          update members
          set name = ${label}, initials = ${initialsOf(label)}
          where company_id = ${member.company_id} and lower(email) = ${email}
        `;
        const next = await loadSnapshot(sql, member);
        return { ...next, lastMail: { sent: false, reason: "name-updated", email } };
      }
      return { ...snap, lastMail: { sent: false, reason: "already-member", email } };
    }
    if ((pending[0]?.n ?? 0) === 0) {
      await sql`
        insert into invites (id, company_id, email, name, department, invited_by)
        values (${nid()}, ${member.company_id}, ${email}, ${data.name.trim() || email.split("@")[0]}, ${data.department}, ${member.user_id})
      `;
    } else if (data.name.trim()) {
      await sql`
        update invites set name = ${data.name.trim()}, department = ${data.department}
        where company_id = ${member.company_id} and lower(email) = ${email}
      `;
    }
    const mail = inviteEmail({
      to: email,
      name: data.name.trim() || email.split("@")[0],
      inviter: member.name,
      department: data.department,
    });
    const result = await sendMail({ to: email, ...mail }).catch((err) => {
      console.error("[invite mail]", err);
      return { sent: false as const, reason: "provider" };
    });
    const next = await loadSnapshot(sql, member);
    return { ...next, lastMail: { sent: result.sent, reason: result.sent ? undefined : result.reason, email, detail: "detail" in result ? result.detail : undefined } };
  });

export const cancelInviteFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data: id }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    await sql`delete from invites where id = ${id} and company_id = ${member.company_id}`;
    return loadSnapshot(sql, member);
  });

export const assignWorkFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    (input: {
      title: string;
      notes: string;
      due: string | null;
      target: "person" | "department" | "all";
      personIds?: string[];
      department?: string;
    }) => input,
  )
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const title = data.title.trim();
    if (!title) return snap;
    const joined = await sql<MemberRow>`select * from members where company_id = ${member.company_id}`;
    let recipients = joined;
    let targetLabel = "Everyone";
    if (data.target === "person") {
      const ids = new Set(data.personIds ?? []);
      recipients = joined.filter((p) => ids.has(p.user_id));
      targetLabel = recipients.length === 1 ? recipients[0].name : `${recipients.length} people`;
    } else if (data.target === "department") {
      recipients = joined.filter((p) => p.department === data.department);
      targetLabel = `${data.department} · ${recipients.length}`;
    } else {
      targetLabel = `Everyone · ${joined.length}`;
    }
    if (!recipients.length) return snap;
    const groupId = nid();
    for (const p of recipients) {
      const id = nid();
      await sql`
        insert into assignments (id, company_id, person_id, title, department, notes, due, state, group_id, target_label)
        values (${id}, ${member.company_id}, ${p.user_id}, ${title}, ${p.department}, ${data.notes.trim()}, ${data.due}, ${"open"}, ${groupId}, ${targetLabel})
      `;
    }
    return loadSnapshot(sql, member);
  });

export const startAssignmentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; date: string; start: string }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const asg = (
      await sql<{ id: string; person_id: string; title: string; notes: string }>`
        select a.id, a.person_id, a.title, a.notes
        from assignments a
        join members m on m.user_id = a.person_id
        where a.id = ${data.id} and m.company_id = ${member.company_id}
      `
    )[0];
    if (!asg) return snap;
    const lead = member.role === "owner" || member.role === "admin";
    if (asg.person_id !== member.user_id && !lead) return snap;
    const workCat = (
      await sql<{ id: string }>`
        select id from categories where company_id = ${member.company_id} and kind = 'work' order by name limit 1
      `
    )[0];
    const prog = `${member.company_id}:prog`;
    await sql`update assignments set state = 'started' where id = ${asg.id}`;
    await sql`
      insert into tasks (id, person_id, date, name, category_id, status_id, start_hm, end_hm, notes, assignment_id)
      values (${nid()}, ${asg.person_id}, ${data.date}, ${asg.title}, ${workCat?.id ?? ""}, ${prog}, ${data.start}, ${null}, ${asg.notes}, ${asg.id})
    `;
    await notifyLeadsExcept(
      sql,
      member.company_id,
      member.user_id,
      `${member.name} started ${asg.title}`,
      "Start = now on their tracker. Tap to open.",
      "assignment_start",
      asg.person_id,
    );
    return loadSnapshot(sql, member);
  });

export const completeAssignmentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; end: string }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const asg = (
      await sql<{ id: string; title: string; person_id: string }>`
        select a.id, a.title, a.person_id
        from assignments a
        join members m on m.user_id = a.person_id
        where a.id = ${data.id} and m.company_id = ${member.company_id}
      `
    )[0];
    if (!asg) return snap;
    const lead = member.role === "owner" || member.role === "admin";
    if (asg.person_id !== member.user_id && !lead) return snap;
    const done = `${member.company_id}:done`;
    await sql`update assignments set state = 'done' where id = ${asg.id}`;
    await sql`
      update tasks set end_hm = ${data.end}, status_id = ${done}
      where assignment_id = ${asg.id} and end_hm is null
    `;
    await notifyLeadsExcept(
      sql,
      member.company_id,
      member.user_id,
      `${member.name} completed ${asg.title}`,
      "Ended on their tracker. Tap to open.",
      "assignment_done",
      asg.person_id,
    );
    return loadSnapshot(sql, member);
  });

export const sendMessageFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { conversationId: string; body: string }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const body = data.body.trim();
    if (!body) return snap;
    const allowed = (
      await sql<{ n: number }>`
        select count(*)::int as n from conversation_members
        where conversation_id = ${data.conversationId} and user_id = ${member.user_id}
      `
    )[0];
    if (!allowed?.n) return snap;
    await sql`
      insert into messages (id, conversation_id, sender_id, body)
      values (${nid()}, ${data.conversationId}, ${member.user_id}, ${body})
    `;
    return loadSnapshot(sql, member);
  });

export const requestAdminFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || member.role !== "employee") return snap;
    await sql`update members set admin_requested = true where user_id = ${member.user_id}`;
    const leads = await sql<{ user_id: string }>`
      select user_id from members where company_id = ${member.company_id} and role in ('owner','admin')
    `;
    for (const lead of leads) {
      await sql`
        insert into notices (id, person_id, title, body, kind, related_person_id)
        values (${nid()}, ${lead.user_id}, ${`${member.name} requested Admin`}, ${"They asked from Profile. Approve to give company tools."}, ${"admin_request"}, ${member.user_id})
      `;
    }
    return loadSnapshot(sql, member);
  });

export const decideAdminFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { personId: string; approve: boolean }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const target = (
      await sql<MemberRow>`select * from members where user_id = ${data.personId} and company_id = ${member.company_id}`
    )[0];
    if (!target || target.role === "owner") return snap;
    if (data.approve) {
      await sql`update members set role = 'admin', admin_requested = false where user_id = ${target.user_id}`;
    } else {
      await sql`update members set role = 'employee', admin_requested = false where user_id = ${target.user_id}`;
    }
    await sql`
      insert into notices (id, person_id, title, body, kind)
      values (
        ${nid()}, ${target.user_id},
        ${data.approve ? "You’re an Admin" : "Admin request declined"},
        ${data.approve ? "You have the same company tools as other admins. Owner stays unique." : "You remain an employee. You can request again later."},
        ${"admin_decision"}
      )
    `;
    await sql`delete from notices where kind = 'admin_request' and related_person_id = ${target.user_id}`;
    return loadSnapshot(sql, member);
  });

export const promoteAdminFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { personId: string; role: "employee" | "admin" }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    if (data.role !== "employee" && data.role !== "admin") return snap;
    const target = (
      await sql<MemberRow>`select * from members where user_id = ${data.personId} and company_id = ${member.company_id}`
    )[0];
    if (!target || target.role === "owner") return snap;
    await sql`
      update members set role = ${data.role}, admin_requested = false
      where user_id = ${target.user_id} and company_id = ${member.company_id} and role <> 'owner'
    `;
    await sql`delete from notices where kind = 'admin_request' and related_person_id = ${target.user_id}`;
    return loadSnapshot(sql, member);
  });

export const removeMemberFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((personId: string) => personId)
  .handler(async ({ context, data: personId }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    if (personId === member.user_id) return snap;
    const target = (
      await sql<MemberRow>`select * from members where user_id = ${personId} and company_id = ${member.company_id}`
    )[0];
    if (!target || target.role === "owner") return snap;
    await sql`delete from tasks where person_id = ${personId}`;
    await sql`delete from day_bounds where person_id = ${personId}`;
    await sql`delete from assignments where person_id = ${personId}`;
    await sql`delete from notices where person_id = ${personId} or related_person_id = ${personId}`;
    await sql`delete from conversation_members where user_id = ${personId}`;
    await sql`delete from members where user_id = ${personId} and company_id = ${member.company_id} and role <> 'owner'`;
    return loadSnapshot(sql, member);
  });

export const setCountInTeamFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { personId: string; countInTeam: boolean }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    await sql`alter table members add column if not exists count_in_team boolean not null default true`;
    await sql`
      update members set count_in_team = ${data.countInTeam}
      where user_id = ${data.personId} and company_id = ${member.company_id}
    `;
    return loadSnapshot(sql, member);
  });

export const updateProfileFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { name: string; department?: string; photoUrl?: string | null }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const name = data.name.trim() || member.name;
    let department = member.department;
    let deptRequested = member.dept_requested ?? null;
    if (isLead(member.role) && data.department) {
      department = data.department;
      deptRequested = null;
    } else if (!isLead(member.role) && data.department && data.department !== member.department) {
      const already = member.dept_requested === data.department;
      deptRequested = data.department;
      if (!already) {
        const leads = await sql<{ user_id: string }>`
          select user_id from members where company_id = ${member.company_id} and role in ('owner','admin')
        `;
        for (const lead of leads) {
          await sql`
            insert into notices (id, person_id, title, body, kind, related_person_id)
            values (
              ${nid()}, ${lead.user_id},
              ${`${member.name} requested ${data.department}`},
              ${`They are in ${member.department} and asked to move to ${data.department}.`},
              ${"dept_request"}, ${member.user_id}
            )
          `;
        }
      }
    } else if (!isLead(member.role) && data.department === member.department) {
      deptRequested = null;
    }
    await sql`
      update members
      set name = ${name}, department = ${department}, initials = ${initialsOf(name)},
          photo_url = ${null}, dept_requested = ${deptRequested}
      where user_id = ${member.user_id}
    `;
    return loadSnapshot(sql, member);
  });

export const decideDepartmentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { personId: string; approve: boolean }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const target = (
      await sql<MemberRow>`select * from members where user_id = ${data.personId} and company_id = ${member.company_id}`
    )[0];
    if (!target || !target.dept_requested) return snap;
    const nextDept = data.approve ? target.dept_requested : target.department;
    await sql`
      update members
      set department = ${nextDept}, dept_requested = null
      where user_id = ${target.user_id}
    `;
    await sql`
      insert into notices (id, person_id, title, body, kind)
      values (
        ${nid()}, ${target.user_id},
        ${data.approve ? `Department is now ${nextDept}` : "Department change declined"},
        ${data.approve ? `Owner/Admin approved your move to ${nextDept}.` : `You stay in ${target.department}. You can request again.`},
        ${"dept_decision"}
      )
    `;
    await sql`delete from notices where kind = 'dept_request' and related_person_id = ${target.user_id}`;
    return loadSnapshot(sql, member);
  });

export const markNoticesReadFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    await sql`update notices set read = true where person_id = ${member.user_id}`;
    return loadSnapshot(sql, member);
  });

export const addCategoryFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id?: string; name: string; kind: CategoryKind }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const name = data.name.trim();
    if (!name || data.kind === "wake" || data.kind === "sleep") return snap;
    await sql`
      insert into categories (id, company_id, name, kind, builtin)
      values (${data.id || nid()}, ${member.company_id}, ${name}, ${data.kind}, ${false})
    `;
    return loadSnapshot(sql, member);
  });

export const setCategoryKindFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; kind: CategoryKind }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    if (data.kind === "wake" || data.kind === "sleep") return snap;
    await sql`
      update categories
      set kind = ${data.kind}
      where id = ${data.id}
        and company_id = ${member.company_id}
        and kind not in ('wake', 'sleep')
        and builtin = false
    `;
    return loadSnapshot(sql, member);
  });

export const renameCategoryFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; name: string }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const name = data.name.trim();
    if (!name) return snap;
    await sql`
      update categories
      set name = ${name}
      where id = ${data.id} and company_id = ${member.company_id} and builtin = false
    `;
    return loadSnapshot(sql, member);
  });

export const deleteCategoryFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data: id }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const fallback = (
      await sql<{ id: string }>`
        select id from categories where company_id = ${member.company_id} and kind = 'work' and builtin = true limit 1
      `
    )[0];
    if (fallback) {
      await sql`update tasks set category_id = ${fallback.id} where category_id = ${id}`;
    }
    await sql`delete from categories where id = ${id} and company_id = ${member.company_id} and builtin = false`;
    return loadSnapshot(sql, member);
  });

export const addStatusFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((name: string) => name)
  .handler(async ({ context, data: name }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const trimmed = name.trim();
    if (!trimmed) return snap;
    await sql`
      insert into statuses (id, company_id, name, builtin)
      values (${nid()}, ${member.company_id}, ${trimmed}, ${false})
    `;
    return loadSnapshot(sql, member);
  });

export const deleteStatusFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data: id }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member) return snap;
    const fallback = `${member.company_id}:pend`;
    await sql`update tasks set status_id = ${fallback} where status_id = ${id}`;
    await sql`delete from statuses where id = ${id} and company_id = ${member.company_id} and builtin = false`;
    return loadSnapshot(sql, member);
  });

export const addDepartmentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((name: string) => name)
  .handler(async ({ context, data: name }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const trimmed = name.trim();
    if (!trimmed) return snap;
    await sql`
      insert into departments (id, company_id, name)
      values (${nid()}, ${member.company_id}, ${trimmed})
      on conflict do nothing
    `;
    return loadSnapshot(sql, member);
  });

export const renameDepartmentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; name: string }) => input)
  .handler(async ({ context, data }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const trimmed = data.name.trim();
    if (!trimmed) return snap;
    const cur = (
      await sql<{ name: string }>`
        select name from departments where id = ${data.id} and company_id = ${member.company_id}
      `
    )[0];
    if (!cur) return snap;
    await sql`update departments set name = ${trimmed} where id = ${data.id} and company_id = ${member.company_id}`;
    await sql`update members set department = ${trimmed} where company_id = ${member.company_id} and department = ${cur.name}`;
    await sql`update invites set department = ${trimmed} where company_id = ${member.company_id} and department = ${cur.name}`;
    return loadSnapshot(sql, member);
  });

export const deleteDepartmentFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => id)
  .handler(async ({ context, data: id }) => {
    const { sql, member, snap } = await forUser(context.userId);
    if (!member || !isLead(member.role)) return snap;
    const cur = (
      await sql<{ name: string }>`
        select name from departments where id = ${id} and company_id = ${member.company_id}
      `
    )[0];
    if (!cur) return snap;
    const rest = await sql<{ name: string }>`
      select name from departments where company_id = ${member.company_id} and id <> ${id} order by name
    `;
    const fallback = rest[0]?.name ?? "Operations";
    await sql`update members set department = ${fallback} where company_id = ${member.company_id} and department = ${cur.name}`;
    await sql`update invites set department = ${fallback} where company_id = ${member.company_id} and department = ${cur.name}`;
    await sql`delete from departments where id = ${id} and company_id = ${member.company_id}`;
    return loadSnapshot(sql, member);
  });

export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .validator((email: string) => email)
  .handler(async ({ data }) => {
    const email = data.trim().toLowerCase();
    if (!email.includes("@")) return { ok: true };
    const sql = await getSql();
    const user = (
      await sql<{ id: string }>`select id from "user" where lower(email) = ${email} limit 1`
    )[0];
    if (!user) return { ok: true };
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await sql`delete from password_resets where user_id = ${user.id}`;
    await sql`
      insert into password_resets (id, user_id, token_hash, expires_at)
      values (${nid()}, ${user.id}, ${tokenHash}, now() + interval '1 hour')
    `;
    const mail = resetEmail({ to: email, token });
    await sendMail({ to: email, ...mail }).catch((err) => console.error("[reset mail]", err));
    return { ok: true };
  });

export const resetPasswordFn = createServerFn({ method: "POST" })
  .validator((input: { token: string; password: string }) => input)
  .handler(async ({ data }) => {
    const password = data.password;
    if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
    const tokenHash = createHash("sha256").update(data.token.trim()).digest("hex");
    const sql = await getSql();
    const row = (
      await sql<{ id: string; user_id: string }>`
        select id, user_id from password_resets
        where token_hash = ${tokenHash} and used = false and expires_at > now()
        limit 1
      `
    )[0];
    if (!row) return { ok: false, error: "This reset link is invalid or expired." };
    const hashed = await hashPassword(password);
    const existing = (
      await sql<{ id: string }>`
        select id from "account" where "userId" = ${row.user_id} and "providerId" = 'credential' limit 1
      `
    )[0];
    if (existing) {
      await sql`
        update "account" set password = ${hashed}, "updatedAt" = now() where id = ${existing.id}
      `;
    } else {
      await sql`
        insert into "account" (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
        values (${nid()}, ${row.user_id}, ${"credential"}, ${row.user_id}, ${hashed}, now(), now())
      `;
    }
    await sql`update password_resets set used = true where id = ${row.id}`;
    return { ok: true };
  });
