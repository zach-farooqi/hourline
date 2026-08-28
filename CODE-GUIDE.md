# Hourline code guide

This file explains **what the code is**, **why each part exists**, and **what it does**.

It is **not** a comment on every single line (that would be thousands of lines and unreadable). It is a map of the repo a manager or intern can follow, plus a closer look at the pieces that actually make Hourline Hourline (hour math, login, company data, Inbox).

**Repo:** `zach-farooqi/hourline`  
**App:** React + TanStack Start, Tailwind, Better Auth, Postgres (Supabase), Vercel.

---

## How a click becomes hours

```
Browser (React screens)
    → Zustand store (design-store.ts)   // one in-memory copy of the company
        → Server function (hourline-api.ts)  // POST, runs on Vercel
            → Postgres (Supabase)            // the only source of truth
        ← snapshot of people, tasks, assignments, notices
    ← screen re-renders
```

**Why this shape**

- The browser never talks to Postgres directly (safer).
- Vercel **does not stay connected**. It only runs when someone **opens** the app or **saves**. That is why idle phone + desktop tabs are cheap.
- There is **no live refresh**. The other person must refresh to see your save.

---

## Folders (why they exist)

| Path | Why it is here | What it does |
| --- | --- | --- |
| `src/routes/` | TanStack Start needs a file per URL | `/` = the app, `/login`, `/reset-password`, `/api/auth/*` |
| `src/components/` | Screens and dialogs | What the user sees |
| `src/lib/` | Logic that is not a screen | Math, database, email, auth, store |
| `src/lib/auth/` | Better Auth wiring | Sessions, cookies, password |
| `src/lib/hour-math.ts` | The product rule | Awake / productive / personal / buffer |
| `src/lib/hourline-api.ts` | All company writes | Invite, assign, save task, roles |
| `src/lib/design-store.ts` | UI state | Who you are, which tab, last snapshot |
| `migrations/` | Database schema | Tables created once on Postgres |
| `HOW-TO-TEST.md` | Human test script | Click paths, not code |

Scaffold leftovers (`chat-screen`, `app-data`, `multiplayer`, `preview-host-bridge`) exist because this started as a Grok Build app. **Hourline v1 does not use Chat or live multiplayer.** They are unused for the product.

---

## 1. Hour math — `src/lib/hour-math.ts`

**Necessary because:** the whole product is “hours that always balance.” If this file is wrong, dashboards lie.

| Function | What it does | Why |
| --- | --- | --- |
| `parseHm("14:30")` | Turns clock text into minutes from midnight (870) | Computers add minutes, not `"2:30 PM"` |
| `closedEnd(start, end)` | If end < start, add 24 hours | `21:00 → 01:00` is overnight on the wake date |
| `mergeUnion(ranges)` | Overlapping work blocks become one | Two meetings 10–14 and 13–15 count as **10–15**, not 6 hours |
| `subtractCuts(work, breaks)` | Punch holes in work for personal/break | Lunch inside a work block is **not** productive |
| `toInterval(...)` | Open task (no end): today → now; past day → ignore until an end exists | Matches the spec |
| `computeDayTotals(...)` | Returns awake, productive, personal, buffer | **Balance always:** awake = productive + personal + buffer |

**Buffer is never a category the user picks.** It is “awake time with nothing logged.”

**Cancelled:** status is a label. If the row has start/end, minutes still count.

Tests: `src/lib/hour-math.test.ts` — nested work, union, cancelled inside another block, open task today vs past, wake without sleep, hold/resume.

---

## 2. Company server — `src/lib/hourline-api.ts`

**Necessary because:** every Save must hit Postgres with permission checks (employee cannot edit someone else; Owner cannot be demoted).

Important helpers:

| Piece | What it does | Why |
| --- | --- | --- |
| `nid()` | New UUID | Every row needs a unique id |
| `isLead(role)` | Owner or Admin | Team / Assign / invite |
| `ensureMember` | Find you in `members`, or join from invite, or waitlist | Strangers cannot see Pryd |
| `loadSnapshot` | One package: people, tasks, bounds, assignments, notices | One round trip per visit or save |
| `bootstrapHourline` | **POST**, once per visit | Old GET loop called this thousands of times/day |
| `notifyLeadsExcept` | Inbox cards for other Owner/Admins | Start/End track without email |

**Deletes that keep the database small**

- Notices that are not access or assignment Start/End are deleted on load.
- After CEO **opens Inbox**, those Start/End cards are marked read and removed on the **next** visit.

**Main actions (each is one Vercel function + one DB write)**

| Export | User action | Server does |
| --- | --- | --- |
| `saveTaskFn` | Add/edit task | Upsert `tasks`; if linked assignment gets an end → mark assignment `done` + notify leads |
| `deleteTaskFn` | Delete task | Delete row if you own it (or lead) |
| `setBoundFn` | Wake / Sleep | Upsert `day_bounds`; sleep auto-closes leftover In Progress |
| `assignWorkFn` | Assign dialog | One `assignments` row per recipient |
| `startAssignmentFn` | Inbox **Start** | State `started`, insert tracker row with **start = now**, notify leads |
| `completeAssignmentFn` | **Mark done** | State `done`, write end, notify leads |
| `inviteEmployeeFn` | Add people | `invites` + Gmail |
| `requestAdminFn` / `decideAdminFn` | Access | Notices + role change; Owner never changes |
| `promoteAdminFn` / `setCountInTeamFn` / `removeMemberFn` | Team list | Role, hours on/off, remove from Pryd |
| `updateProfileFn` | Profile save | Name; department request for employees |

`forUser` always reloads the snapshot after a write so the clicker sees fresh data **immediately**. The other browser still needs refresh.

---

## 3. UI memory — `src/lib/design-store.ts`

**Necessary because:** React screens should not each call the server. One store holds the last snapshot plus tab, date, dialogs.

| Field / method | What it does | Why |
| --- | --- | --- |
| `hydrate()` | Calls `bootstrapHourline` **once** (`if (hydrated) return`) | Stops the Vercel/Supabase spike |
| `applySnap` | Replaces people/tasks/notices from the server | Single source after every save |
| `roleView` | `"ceo"` if Owner/Admin else `"employee"` | Hides Team from employees |
| `setTab` / `setDrill` / `openTrackerFor` | Navigation | CEO opens someone’s tracker from Inbox |
| `upsertTask` / `startAssignment` / … | Thin wrappers | Screens stay dumb; server stays strict |

If `hydrate` depended on a new `user` object every render, it would loop. It keys on `user.id` + `hydrated` in `app-shell.tsx`.

---

## 4. Screens — `src/components/`

### `app-shell.tsx`

The chrome: logo, tabs, month/year, download, avatar, mobile bottom nav.

- Redirects to login if no session.
- **Inbox badge** = unread access/Start/End notices **plus** your **open** assignments.
- No bell. Chat tab is forced off.
- 8s timeout on “Loading Hourline…” so a stuck session can go to login.

### `tracker-screen.tsx`

Wake, sleep, four totals, day map, task list, log/edit.

**Necessary because** this is Layer 1 (personal day). Leads can pass `personId` of someone else.

### `dashboard-screen.tsx`

Month / week / day for **one person**. Same hour engine, different grouping.

### `team-screen.tsx`

Company totals. Only leads.

- Sums only people with **Hours on**.
- **Employee/Admin** dropdown; Owner locked.
- **Remove** deletes member data (not the Owner).
- Name click → that person’s dashboard.

### `inbox-screen.tsx`

Three blocks:

1. **Activity** — access requests (Approve/Decline) and Start/End for leads. Tap Start/End → that tracker.
2. **Assigned to you** — Start / Mark done (Admins included).
3. **Team assignments** — current work (`open` / `started`). **Done** is hidden so Inbox does not pile up.

Opening Inbox marks notices read.

### `assign-dialog.tsx` / `invite-dialog.tsx`

Modals. People (checkboxes), department, or everyone. Invite sends mail.

### `profile-screen.tsx`

Name, department, request Admin, sign out. **No photo.**

### `day-map.tsx`

Bar of the day. Hover a **color** → hours for that slice only.

### `category-menu.tsx` / `department-list.tsx` / `download-menu.tsx` / `wordmark.tsx` / `ui.tsx`

Small reusable controls (fonts, buttons, lists). Wordmark shows **Pryd** above **Hourline**.

### `login-screen.tsx` / `routes/reset-password.tsx`

Email + password, show-password, forgot link.

### `notices-panel.tsx` / `chat-screen.tsx`

Leftover. Bell was removed; Chat is not in the nav.

---

## 5. Auth — `src/lib/auth/` + routes

**Necessary because:** cookies prove who you are. Better Auth stores `user`, `session`, `account` in Postgres (`migrations/0001_auth.sql`).

| File | What it does |
| --- | --- |
| `server.ts` | Auth instance, `BETTER_AUTH_URL` must be the real site or reset links go to the wrong host |
| `client.ts` | Browser session; **no** refetch on focus (that was extra Vercel traffic) |
| `middleware.ts` | Server functions refuse work without a logged-in id |
| `gates.tsx` | Send anonymous users to `/login` |
| `routes/api/auth/$.ts` | Catch-all Better Auth HTTP API |

Google/X login is not used in v1 (cost + setup). Email/password + Gmail SMTP only.

---

## 6. Database — `src/lib/db.ts` + `migrations/`

`db.ts` talks to **Supabase Postgres** when `DATABASE_URL` is set, otherwise a local preview DB.

| Migration | Why |
| --- | --- |
| `0001_auth.sql` | Login tables |
| `0002_hourline.sql` | `companies`, `members`, `tasks`, `day_bounds`, `assignments`, `notices`, … |
| `0003_departments.sql` | Editable department list |
| `0004_password_resets.sql` | Forgot-password tokens |
| `0005_rls.sql` | Row security at the SQL layer |
| `0006_dept_request.sql` | `dept_requested` column |
| `0007_clear_photos.sql` | Dropped stored photos (egress) |
| `0008_count_in_team.sql` | **Hours on/off** for Team totals |

**What eats storage (tiny for 10 people):** rows in `tasks` and `day_bounds`. Notices are trimmed. Photos and chat messages are not loaded.

---

## 7. Email — `src/lib/mail.ts`

**Necessary because:** invite and reset must leave the building.

Prefers **Gmail SMTP** (`SMTP_USER` / `SMTP_PASS` app password). Resend is leftover and not the v1 path.

---

## 8. Config — `src/lib/hourline-config.ts`

Owner email, company name **Pryd**, default categories/statuses/departments, avatar colors.

**Why a file:** changing Owner/company in one place, not hunted through screens.

---

## 9. Types / seed shapes — `src/lib/mock.ts`

TypeScript types (`Person`, `Task`, `Assignment`, `Notice`, …). Named “mock” from the design-preview era. **Production data is Postgres**, not this file’s sample people.

---

## 10. Export — `src/lib/export-report.ts`

CSV download and print-HTML “PDF” for the **current page**. Team export respects **Hours on**.

---

## 11. Router — `src/routes/` + `src/router.tsx`

| Route | Why |
| --- | --- |
| `/` | Logged-in shell |
| `/login` | Sign in |
| `/reset-password` | Token from email |
| `/api/auth/$` | Better Auth |

`routeTree.gen.ts` is generated. Do not edit by hand.

---

## 12. Styles — `src/styles.css`

Tailwind + fonts chosen to sit close to Dayline (display + UI sans). Dark surface tokens (`bg`, `surface`, `work`, `personal`, `buffer`).

---

## Why some things look “extra”

| Thing | Status | Why it is in the tree |
| --- | --- | --- |
| Chat | Removed from product | Old screen file still on disk |
| Profile photos | Removed | Column may exist; API writes `null` |
| `bootstrapHourline` | **Keep** | One load per visit — **not** a tracker of idle time |
| `preview-host-bridge` | Preview only | Grok live preview iframe |
| `app-data/` | Scaffold | Not Hourline’s company layer |

---

## If you change code later

1. Hour rules → `hour-math.ts` + tests.  
2. Who can do what → `hourline-api.ts` (never trust the browser alone).  
3. New button → component + store wrapper + server function.  
4. **Never** poll every few seconds. That is what burned Vercel.  
5. Live Start/End for the whole team is **v2 (Supabase Realtime)**, not a `setInterval` in `app-shell`.

For clicks, use **[HOW-TO-TEST.md](./HOW-TO-TEST.md)**. This file is the map of **why the code is there**.
