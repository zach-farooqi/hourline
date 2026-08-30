# Prompt: build Hourline from scratch (current product)

Copy everything below the line into a new Grok Build / coding session.

---

Build a new product named **Hourline** for company **Pryd**. Do not clone, import, or continue https://github.com/Masiddiquit/dayline. Same ideas, new codebase, new GitHub repo, new Vercel project, new Supabase project.

Owner: `farooqi.zaheer@gmail.com`. Brand: **Pryd** above **Hourline** on every screen. Dark UI, serif display (Newsreader) + Inter, close to Dayline’s feel but original.

## Stack

TanStack Start, React, Tailwind, Better Auth (email/password only), Postgres (Supabase `DATABASE_URL`), Vercel. Free tiers. No Google / X login. Invite + forgot-password email via **Gmail SMTP** (`SMTP_USER` / `SMTP_PASS` app password), not Resend-on-unverified-domain.

No live refresh. No polling. No websockets. No online dots. One server load per visit (`bootstrapHourline` POST once). Idle tabs must not call Vercel.

## Out of scope (do not build)

Chat, profile photos, GPS, payroll, email for task start/end, cloning Dayline, multi-company, WhatsApp/n8n, App Store.

Avatars = initials only.

## Two layers in v1 (both required)

### Layer 1 — personal daily tracker (every user)

Log wake → sleep. Overlaps and gaps are normal.

Hour math (non-negotiable; write tests):

* Productive = work time. Overlapping work is **unioned** (count once).
* Personal / Break sitting inside a work block is **cut out** of productive.
* Buffer = awake time with nothing logged. Not a category the user picks.
* Awake = wake → sleep. If sleep empty today, awake = wake → now (or last task end if later).
* Cancelled still counts hours if it has start/end. Status is a label, not a delete.
* Open task (start, empty end) counts until now, **only on that calendar day**. Open task on a past day with no end = 0.
* Sleep auto-closes leftover In Progress (End = sleep, Completed). Clearing sleep does not reopen them.
* End earlier than start (21:00 → 01:00) = overnight on the **wake date**.
* Balance always: awake = productive + personal + buffer.

Example that tests must match:

* Work 10:00–14:00
* Nested work 12:30–13:00
* Another work 13:00–15:00
* Personal/lunch 13:00–13:30

Overlapping work unioned; lunch cut out; gaps in wake→sleep = buffer.

Hold then Resume = two intervals; day productive unions them minus breaks.

**Type vs category**

* Category = label (Operations, Web Designing, …). Built-ins: Operations, Admin, Marketing (work), Personal, Break.
* **Type on a task** = work | personal | break for **that row only**. Changing Type must not rewrite the whole category.
* New custom category defaults to **work**. Pencil-edit custom category: rename + default type + **Save** + **Cancel** (Escape cancels). Built-ins have no pencil.
* Colors = the three chart colors only: work/productive **teal** `#6aa89e`, personal+break **gold** `#c4a06c`, buffer **gray** `#7a776f`. Chips and gantt use `task.kind ?? category.kind`.

Wake / Sleep Now + Clear. End Now on a task sets status Completed.

Statuses: Pending, In Progress, Completed, On Hold, Cancelled. Hold/Resume on list.

### Layer 2 — company (Owner + Admins)

Roles: **owner** (CEO, unique, never demote/remove), **admin** (same company powers except owner lock), **employee**.

Employees: Dashboard, Daily tracker, Inbox, Profile. **No Team tab.** Cannot see others’ hours.

Owner/Admin: Team ledger (month → week → day), invite, assign, promote, remove, Hours on/off, drill into a person’s **full dashboard + tracker**.

**Hours on / Hours off** per person on Team. Off = their hours (often CEO buffer) excluded from company totals/export. They still appear in the list.

**Assign:** People (multi checkbox), Department, or Everyone. Title, notes, due.

**Inbox**

* No bell.
* Badge = unread access notices + **open** assignments assigned to me + (for leads) unread Start/End notices.
* Employee: Assigned to you with **Start** (creates tracker row, start = now, In Progress) then **Mark done**.
* Leads: Team assignments = current work (`open`/`started`). Hide `done`.
* Activity: admin_request, dept_request, admin_decision, dept_decision, assignment_start, assignment_done only. Delete all other notice kinds. After the viewer opens Inbox, mark read; delete seen decisions/start/end on next visit.
* Start/End: notify other Owner/Admins (not the actor). Tap card → that person’s tracker.
* **No live ping.** Other person **refreshes**.

**Access**

* Employee Profile: Request Admin; department change needs Owner/Admin approve.
* Owner/Admin: Inbox Approve/Decline; Team dropdown Employee/Admin; tracker Access dropdown when viewing someone (Owner locked).
* Invite by email + display name. Display name from invite **wins** over email-local-part. If they already joined, submitting Add people with a name **updates** their display name.
* Departments editable/deletable/addable in lists; scrollable.

**Edited by:** If Owner/Admin saves another person’s task or wake/sleep, stamp `edited_by` **on that same save** (no extra request). Show “Edited by {name}”. If the owner of the row saves later, clear the stamp.

## Screens

* Login: email, password, **show password**, forgot password (reset URL must be the real app host, not example.com).
* Dashboard: month cards, daily split bars (hover a **color** → hours for that slice only, not the date), weekly table, day chips. Month/year pickers on **phone** too (second header row).
* Daily tracker: wake/sleep, four totals, day map, task list, log/edit sheet.
* Team: stats, chart, weeks, department split, By person (stack on mobile: name, then Employee/Admin, Remove, Hours on/off). Tap name → their dashboard.
* Profile: name, department, request admin, sign out. No photo.
* Download: PDF (print HTML) + CSV for **this page**. Team export respects Hours on.

Mobile: bottom nav Dash / Day / Team / Inbox / You. Team person rows must not crush names. Select chevrons light (`#eceae4`) on dark pills.

## Data / auth rules

* Server functions enforce permission. Employees cannot edit others.
* `bootstrapHourline` is POST once per visit; never GET-loop.
* Notices trimmed as above so Inbox does not grow.
* No photos in DB.

## Tests (must have)

* Nested personal inside overlapping work + buffer (example above)
* Overlapping work unioned, not summed
* Cancelled hours count; cancelled fully inside another work block adds 0 extra
* Open task today until now; open past day 0 until end exists
* Wake without sleep today → awake wake→now
* Hold then Resume = two intervals; productive unions minus breaks

## Deploy

GitHub (user pushes). Supabase Postgres. Vercel. Env: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` = production origin, `SMTP_USER`, `SMTP_PASS`. Hobby is fine for intern demo; do not poll.

Ship both layers in v1. If anything is missing, ask before coding. Confirm name Hourline and company Pryd on the first design, then implement.
