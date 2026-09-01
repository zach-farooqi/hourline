# Hourline — paste-this prompt (product as of 31 Aug 2026)

Copy from **START PROMPT** through **END PROMPT** into a new Grok Build / coding agent. Do not clone Dayline.

---

START PROMPT

Build **Hourline** from scratch. Do not clone, import, or continue https://github.com/Masiddiquit/dayline. Same ideas, new codebase.

## Identity

- Product name: **Hourline** (confirm on first design, then lock).
- Company: **Pryd**. Wordmark: **Pryd** in tiny caps above **Hourline** (Newsreader serif + Inter). Every signed-in screen.
- Owner email (creates company, unique Owner role): `farooqi.zaheer@gmail.com`
- Live reference (do not copy code; match behavior): https://hourline-phi.vercel.app
- Reference look: Dayline’s dark ledger (dashboard + daily tracker). Original CSS, original components.

## Stack (required)

TanStack Start + React + Tailwind v4 + Zustand client store hydrated from TanStack Start **server functions**. Postgres (Supabase). Better Auth **email/password only**. Deploy Vercel. GitHub; you push.

**Auth:** no Google, no X. Show-password on login and signup. Forgot-password + invite email via **Gmail SMTP** (`SMTP_USER`, `SMTP_PASS` app password). Reset and invite links must use the real `BETTER_AUTH_URL` / app origin — never `example.com`.

**Hard performance rules (intern demo on Vercel Hobby):**

- No live refresh, no polling, no websockets, no presence/online dots.
- One `bootstrapHourline` **POST** per visit (after login). Idle tabs must not call Vercel.
- Inbox/activity is not a chat log. Prune junk notices so the table does not grow.
- No profile photos, no chat, no media. Initials avatars only.

If the user later wants WhatsApp/n8n/voice logging: do not build it in v1. That needs a later API.

## Out of scope v1

Chat, DMs, profile pictures, GPS, payroll, email notifications for Start/End, cloning Dayline, many companies, App Store, Google login, Resend-on-unverified-domain as the only mail path.

## Two layers, both in v1

### Layer 1 — personal daily tracker (every user)

A person logs from wake to sleep. Overlaps and gaps are normal.

**Hour math (non-negotiable; unit tests required)**

- Productive = work time. Two work tasks at the same time are **unioned** (count once, not summed).
- Personal / Break sitting inside a work block is **cut out** of productive.
- Buffer = awake time with nothing logged. Not a category the user picks.
- Awake = wake → sleep. If sleep is empty **today**, awake = wake → now (or last task end if later).
- Cancelled still counts hours if it has start/end. Status is a label, not a delete.
- Open task (start, empty end) counts until now, **only on that calendar day**. Open task on a **past** day with no end = **0** until an end exists.
- Sleep auto-closes leftover **In Progress** (End = sleep, Status = Completed). Clearing sleep does **not** reopen them.
- End earlier than start (21:00 → 01:00) = overnight on the **wake date**.
- Balance must always hold: `awake = productive + personal + buffer`.

Must-match example:

- Work 10:00–14:00
- Nested work 12:30–13:00
- Another work 13:00–15:00
- Personal/lunch 13:00–13:30

Hold then Resume = **two intervals**; day productive unions them minus breaks.

**Category vs Type**

- Category = label. Built-ins (locked, no pencil): Operations, Admin, Marketing = work; Personal; Break.
- Custom categories allowed (e.g. Web Designing, Content Creation). New custom defaults to **work**.
- **Type on Edit task** (Work / Personal / Break) applies to **this row only**. Must not rewrite the whole category (that was a bug: clicking Break on Operations turned every Operations task gold).
- Pencil on a **custom** category: rename + default type + Save + **Cancel** (Escape cancels, no write). Built-ins have no pencil.
- Hour color uses `task.kind ?? category.kind`.
- **Only three colors**, same as the chart:
  - Work / productive: teal `#6aa89e`
  - Personal **and** Break: gold `#c4a06c`
  - Buffer: gray `#7a776f`
- Existing custom categories whose names are not Personal/Break should be treated as work (so Web Designing is teal).

**Tracker UX**

- Wake (Day started) / Sleep (Day ended): time field, Now, Clear.
- If sleep empty today: banner that awake runs until now.
- Four cards: Productive, Personal, Buffer, Awake + one-line balance.
- Day map: allocated bar (union) + logged gantt rows.
- Task list: time, name, notes, category chip (chart color), duration, status, Hold / Resume.
- Log/Edit sheet: Name, Category (accordion menu — opening Status closes Category), Type for **this task**, Status, Start/End (Now / Clear; End Now sets Completed), Notes, Save, Delete.
- CEO/Admin viewing someone else’s tracker: “editing as CEO/Admin”, Access dropdown Employee/Admin (Owner locked), can log/edit their rows.

**Statuses:** Pending, In Progress, Completed, On Hold, Cancelled. Custom statuses allowed; do not duplicate built-in names.

### Layer 2 — company (Owner + Admins)

**Roles**

- `owner` — unique. Never demote, never Remove, never change Owner access.
- `admin` — same company powers as Owner except the owner lock.
- `employee` — own tracker + dashboard + inbox + profile. **No Team tab.** Cannot see others’ hours.

Waitlist: if email is not invited and is not Owner, show “Ask an Owner or Admin at Pryd to invite this email.” Owner first login seeds company Pryd.

**Team ledger** (Owner/Admin)

- Month totals (only people with **Hours on**). Then weekly table, then week day chips, then department split for selected day, then **By person**.
- **Hours on / Hours off** per person. Off = exclude from company charts/export (CEO/Admin buffer is often huge). Person still listed.
- By person: day’s productive from **that day’s logged tasks**, not lifetime assignment counts. If they deleted tasks, 0m and no done/open line.
- Tap name → **full Dashboard + Daily tracker** of that person (not tracker-only). Back to team.
- Mobile: stack name, then Access / Remove / Hours. Do not crush the name. Header Add people + Assign wrap.
- Access: Employee/Admin `<select>` with light chevron. Remove with confirm (not owner, not self).
- Invite pending rows: name · email · dept, Cancel. Hidden from logging until they join.

**Add people**

- Work email, Display name (optional), Department (list add/rename/delete, scrollable).
- Send invite (Gmail SMTP). Copy join link fallback (`{origin}/login`).
- Invite **display name wins** over Better Auth email-local-part on join.
- If that email **already joined** and you type a display name, **update** members.name (do not error only).

**Assign**

- Title, notes, due.
- Target: People (**checkboxes**, multi), Department, or Everyone.
- Creates assignment rows. Inbox for assignee; not a tracker row until they tap Start.

**Inbox** (no bell)

- Subtitle: assignments + access, not a dump of every save.
- Badge on Inbox tab: unread access notices + my **open/started** assignments + (leads) unread `assignment_start` / `assignment_done`.
- Employee: “Assigned to you” with **Start** (tracker row, start=now, In Progress, assignment started) then **Mark done**. Hide `done` from lists (keep in DB).
- Leads: Team assignments = open/started. Tap Start/End activity → that person’s tracker.
- When assignee Starts or Marks done: notify **other** Owner/Admins (`assignment_start` / `assignment_done`). Actor does not notify themselves.
- Keep notice kinds: `admin_request`, `admin_decision`, `dept_request`, `dept_decision`, `assignment_start`, `assignment_done`. **Delete all other kinds** company-wide on load.
- After user opens Inbox: mark those notices read. Next bootstrap: delete seen decisions/start/end for that user.
- **Refresh to see** another person’s action. No live ping.

**Profile (You)**

- Display name (Save). Department: employees request change (needs approve); leads can set.
- Request Admin (Inbox for leads). Sign out.
- No photo upload. Initials from name.

**Edited by (no extra Vercel call)**

- If editor `user_id !== task.personId`, same `saveTask` / `setBound` writes `edited_by = editor name`.
- If the row’s owner saves later, `edited_by` = null.
- Show “Edited by {name}” under the task and under wake/sleep.

## Screens checklist

1. Login / signup / forgot / reset (show password).
2. Waitlisted.
3. Dashboard: month title, four stats, daily split stacked bars (hover **the color slice** → hours for that slice only, not the date), weekly breakdown, day chips. Month + year pickers on **phone** as a second header row (`sm:hidden`), desktop in the top bar.
4. Daily tracker (above).
5. Team (leads).
6. Inbox.
7. Profile.
8. Download menu: **this page** PDF (print HTML is OK) + CSV. Team export respects Hours on.

Mobile bottom nav: **Dash / Day / Team / Inbox / You**. Desktop: top tabs. Select arrows cream `#eceae4` (`appearance: none` + SVG chevron). `color-scheme: dark`.

Fonts: `--font-display: Newsreader`, `--font-sans: Inter`. Background `#111210`, surface `#181916`, fg `#eceae4`.

## Data model (Postgres)

`companies`, `members` (user_id, email, name, role owner|admin|employee, department, initials, tone, admin_requested, dept_requested, count_in_team boolean default true), `invites`, `departments`, `categories` (kind work|personal|break, builtin), `statuses`, `day_bounds` (wake, sleep, edited_by), `tasks` (person_id, date, name, category_id, status_id, start_hm, end_hm, notes, assignment_id, kind, edited_by), `assignments` (state open|started|done, group_id, target_label), `notices` (kind, read, related_person_id). Better Auth tables. **No messages / no photo_url in product UI.**

Server functions enforce: employee can only mutate own tasks/bounds; leads can mutate company members’ rows. Owner cannot be demoted or deleted.

`bootstrapHourline`: ensure columns (`alter … if not exists`), prune junk notices, delete this user’s read start/end/decision notices, return snapshot.

Default departments: Leadership, CEO, HR, Sales, Manager, Operations, Marketing, Finance, Engineering, Product, Design, Customer Success, Content, Legal, Accounting, Warehouse, Business Development.

## Tests (must have)

- Nested personal inside overlapping work + buffer (example above)
- Overlapping work unioned, not summed
- Cancelled hours count; cancelled fully inside another work block adds 0 extra
- Open task today until now; open past day 0 until end exists
- Wake without sleep today → awake wake→now
- Hold then Resume = two intervals; productive unions minus breaks

## Process

1. Confirm name Hourline + company Pryd on first design (login, tracker, inbox, CEO team, assign, notifications).
2. Implement + tests. Mock data only for the design pass; then real auth + DB.
3. Deploy: GitHub, Supabase Postgres `DATABASE_URL`, Vercel. Env: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` = production origin, `SMTP_USER`, `SMTP_PASS`.
4. User is not a developer — if they must click in dashboards, give step-by-step. They will not touch Git; you push.

Ask before adding anything not listed. Do not add live tracking, chat, photos, or Google login “for later.”

END PROMPT
