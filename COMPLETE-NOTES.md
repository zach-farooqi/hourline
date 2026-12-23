# Hourline — complete notes

This is the full product note for **Hourline** as it runs today for **Pryd**. It covers what each screen does, how a day is counted, who is allowed to do what, what is stored, and what this version deliberately does not do.

It is written so a person who is not a developer can follow it, and so a later change does not quietly break a rule.

**Site:** https://hourline-phi.vercel.app  
**GitHub:** https://github.com/zach-farooqi/hourline  
**Company name on screen:** Pryd  
**Owner email:** farooqi.zaheer@gmail.com  
**Database:** Supabase Postgres  
**Host:** Vercel  
**Last product commit this note matches:** `70298b4` (weekly breakdown scrolls sideways with real column widths)

Related files, shorter on purpose:

- [HOW-TO-TEST.md](./HOW-TO-TEST.md) — click-by-click test script
- [CODE-GUIDE.md](./CODE-GUIDE.md) — which code file does what

---

## 1. What Hourline is

Hourline has two layers, both in this version.

**Layer 1 — personal day.** Every person logs from wake to sleep. Overlaps and gaps are normal. The day must always balance.

**Layer 2 — company.** Owner and Admins see the team, assign work, change access, and open someone else’s tracker. Employees see their own dashboard, their own day, and their inbox. They do not see Team.

There is **one company** in v1: Pryd. There is no switcher for a second company.

---

## 2. The one rule about “live”

Nothing updates by itself.

- You save. You see your own change immediately.
- The other person sees it only after they **refresh** the page (or close the tab and open it again).
- There is no live green/yellow/red “online” dot.
- There is no chat.
- There is no profile photo. The circle is the initials of the name.

This is on purpose. A connection that stays open all day is what made Vercel expensive. Hourline only talks to the server when someone opens the app or presses Save.

---

## 3. What this version does not have

These are not bugs. Do not test them as missing features.

| Not in v1 | Why |
| --- | --- |
| Chat | Removed to keep the database small |
| Profile photo upload | Removed. Initials only |
| Login with Google or X | Not set up. Email + password only |
| Live inbox badge without refresh | The number updates when that person loads or refreshes |
| Email when a task starts or ends | Email is only **invite** and **forgot password** |
| GPS, screen recording, mileage, bills, social traffic | Out of scope |
| Payroll | Out of scope |
| Many companies | One company: Pryd |
| Realtime “who is working right now” | Would have to stay connected all day |

---

## 4. Who can do what

| Action | Owner | Admin | Employee |
| --- | --- | --- | --- |
| Own dashboard and daily tracker | Yes | Yes | Yes |
| Team tab | Yes | Yes | No |
| See another person’s tracker | Yes | Yes | No |
| Assign a task | Yes | Yes | No |
| Invite someone | Yes | Yes | No |
| Approve or decline Admin access | Yes | Yes | No |
| Change another Admin’s access | Yes | Yes | No |
| Change the Owner’s access | **Nobody** | **Nobody** | **Nobody** |
| Remove a person from Pryd | Yes | Yes | No |
| Remove the Owner | No | No | No |
| Hours on / off for team totals | Yes | Yes | No |
| Edit someone else’s task | Yes | Yes | No |
| Change own display name | Yes | Yes | Yes |
| Request a department change | — | — | Yes. A lead must approve |
| Change own department immediately | Yes | Yes | No. Request only |
| Request Admin | — | — | Yes |

**Owner** is the account whose email is `farooqi.zaheer@gmail.com`. The first time that email signs in, Pryd is created and that person is Owner.

**Admin** is the same tools as Owner, except they cannot touch the Owner role.

**Employee** is a personal tracker plus Inbox.

A person who signs in with an email that was **never invited** sees **Waiting on Pryd**. They are not inside the company.

---

## 5. Sign in, password, email

### Sign in

- Email and password.
- The eye icon shows or hides the password. The same control is on “set a new password.”
- A wrong password shows an error. It does not open a blank app.
- There is no Google button and no X button in this version.

### Forgot password

1. On the login screen, use forgot password.
2. Hourline sends one email through **Gmail** (the address set in Vercel as `SMTP_USER`).
3. The link must open **https://hourline-phi.vercel.app**, not example.com and not a random `vercel.app` preview URL.
4. The person sets a new password and can sign in.

If the mail never arrives, check spam, then check that Vercel still has `SMTP_USER` and `SMTP_PASS` (a Gmail **app password**, not the normal Gmail password).

### Invite

When Owner or Admin adds a person, Hourline stores an invite and sends one email with a link to the site. The new person creates a password from that flow (or signs in if they already have an account with that email) and joins Pryd with the name and department that were typed.

Invite email and forgot-password email are the **only** emails this version sends.

### Session

The browser keeps a cookie. Closing the laptop does not log the person out. They stay signed in on the phone and on the desktop until they sign out or the session expires. That does **not** keep calling Vercel. An idle tab is cheap. A save is one call.

If “Loading Hourline…” sits for about 8 seconds, the screen offers a way back to login instead of spinning forever.

---

## 6. The day, in one sentence

**Awake time is wake → sleep.** Everything logged inside that window is either productive, personal, the part of travel that has nothing else on it, the part of delivery that has nothing else on it, or buffer.

The balance that must hold:

```
awake = productive + personal + travel-only fill + delivery-only fill + buffer
```

**Travelled** and **Delivery** shown as their own numbers are the **full** blocks. They do not shrink when the person also works during the trip. Those full numbers are **not** added on top of awake. Only the leftover fill is inside the balance, so the day is not double-counted.

---

## 7. Clock rules (non-negotiable)

All of these are in `src/lib/hour-math.ts` and covered by `src/lib/hour-math.test.ts`.

| Rule | What it means |
| --- | --- |
| Productive | Work time. Two work tasks at the same time are **unioned** (counted once, not added). |
| Personal and Break | They are the same bucket for the math: **personal**. A personal or break block sitting inside work is **cut out** of productive. |
| Buffer | Awake time with nothing else in it. **You never pick Buffer.** The app calculates it. |
| Awake | Wake → sleep. If sleep is empty **today**, awake runs from wake until **now**, or until the last task ends if that is later. |
| Past day, wake, no sleep | Awake runs until the last task end. It does not run until “now.” |
| No wake | The day is not started. Totals stay empty. Team status is **Not started** unless the day was marked Off, Half day, or Vacation. |
| Cancelled | Still counts hours if it has a start and an end. Status is a label, not a delete. Cancelled work that sits **fully inside** another work block adds **0 extra** hours (union). |
| Open task today | Start filled, end empty, and the date is today: it counts until **now**. |
| Open task on a past day | Counts **0** until someone types an end. The list may still show the row. |
| Sleep closes leftover work | Setting sleep sets End = sleep and Status = Completed on leftover **In Progress** tasks. |
| Clearing sleep | Does **not** reopen those tasks. |
| End earlier than start | `21:00 → 01:00` is overnight on the **wake date**, not a new calendar day. |
| Hold then Resume | Two separate intervals. The day unions them, then subtracts breaks. |
| Off or Vacation | Displayed hours become **0** for that day, even if rows exist. The rows are not deleted. |
| Half day | A label only. Hours still count. |

### Categories and the type on a task

Default categories:

| Category | Default type |
| --- | --- |
| Operations, Admin, Marketing | Work |
| Personal | Personal |
| Break | Break (counts as personal) |
| Travel | Travel |
| Delivery | Delivery |

Choosing a category fills the type. The person can still change the type on **that task**. Changing the type on one task does **not** rewrite every other task that day. (That bug was fixed: type is stored on the task, not by rewriting the category.)

A new category can be added, with a default type. Leads can edit or delete departments in the department list. Built-in hour rules still depend on the **type** (work, personal, break, travel, delivery), not on the category name.

### Statuses

Pending, In Progress, Completed, On Hold, Cancelled.

- **Now** on the End field sets the status to **Completed**.
- Pending work minutes are reported separately. They are still inside productive if the type is work.
- Cancelled work minutes are reported separately and drawn **red**, but those minutes stay inside productive. The dashboard can show a cancelled **count**. The time is not added a second time.
- Open means In Progress or On Hold when the weekly table says “Open.” A task with a start and no end is also treated as open for “is this still running?”

### Colors (the chart, not a rainbow)

The day bar and the daily split use a small set:

| Color role | Meaning |
| --- | --- |
| Teal | Productive / work |
| Gold | Personal and break |
| A travel color | Travel fill |
| A delivery color | Delivery fill |
| Gray | Buffer |
| Red | Cancelled, as a status chip and on the cancelled count. The bar time still sits in productive |

Status chips use their own readable colors so Completed, On Hold, Pending, In Progress, and Cancelled are not the same gold as personal time.

Hover a **slice** of a bar, not the empty date label: that slice’s hours (and the counts the chart was built to show) belong to that color only. Buffer hover is buffer. Teal hover is productive.

---

## 8. Travel — full time, not “travel only” as a second confusing number

**Travelled** on the dashboard is the full length of every Travel block, unioned if two trips overlap.

You can do work, personal, or a break **during** the trip. Those hours count as work or personal. They are **not** removed from **Travelled**.

The part of the trip with nothing else on it is what fills the bar and what reduces buffer. That fill is inside the balance. It is not shown as a second label called “travel only,” because that second number was confusing.

### Example A — New York to Philadelphia, work during the drive

- Travel 10:00–14:00 (4 hours). Wake and sleep cover the day.
- Calls 10:20–11:30 (work).
- Documents 12:00–16:00 (work).
- Design 13:40–15:00 (work).

**Travelled = 4h.** It stays 4h.  
**Productive** is the union of the work blocks (10:20–16:00), with any personal cut out. Work that runs past 14:00 is still productive. It is not “lost” because the drive ended.  
The slice of 10:00–10:20 that is only driving is travel fill, not buffer, and not productive.

### Example B — a long day with two trips

- Leave 5:00, arrive noon. Travel block 5:00–12:00.
- Calls 10:00–11:00 (work).
- Personal 13:00–13:30.
- Searching a store 14:00–16:00 (work).
- Leave 18:00, arrive midnight. Travel block 18:00–00:00.

**Travelled = 7h + 6h = 13h** if both are logged as Travel from departure to arrival.  
(If someone expected 12h, the extra hour is the first trip running until noon, not until 11:00. The number follows the start and end that were typed.)

Work 10:00–11:00 is productive and is still inside the 13h travelled. It is not added again on top of awake.  
Personal 13:00–13:30 is personal.  
Work 14:00–16:00 is productive.  
The driving minutes that have no work and no personal on them are the travel fill inside the balance.

---

## 9. Delivery — local runs, not a city-to-city trip

Delivery is its own type, for a local run: UPS, rice bags, pallets, a 20–30 minute drive that is still “I am delivering,” not “I am travelling to another city.”

Same overlap rule as travel:

- **Delivery** on the dashboard is the **full** delivery block.
- Work or personal done during that run counts as work or personal.
- Those minutes are **not** removed from the Delivery total.
- Only the minutes that are delivery **and nothing else** fill the bar and reduce buffer.
- Delivery is **not** productive by itself. Standing at UPS is not work hours unless a work task is logged on top.

If a delivery block and a travel block cover the same minute, travel is claimed first. That minute is not also delivery fill.

---

## 10. Off, half day, vacation, not started

Set on the day, not as a task category.

| Status | Hours | Team line under the name | Calendar |
| --- | --- | --- | --- |
| Not started | No wake, and the day was not marked off / half / vacation | **Not started** | Empty-day mark, same family as the other dots, so a blank day is still visible |
| Working | Normal math. Shown once wake exists, or the day is explicitly Working | **Working** | Working color |
| Half day | Hours **still count**. The label is the only change | **Half day** | Half-day color |
| Off | Shown hours become 0 | **Off** | Off color |
| Vacation | Shown hours become 0 | **Vacation** | Vacation color |

Off, vacation, and half day win over “they typed a wake time.” A vacation day does not look like a normal working day just because wake was filled.

Default before any wake: **Not started**. Inactive is the same idea; the word on screen is **Not started**.

The team list shows that word **under the person’s name** for the day the team screen is looking at.

---

## 11. Screens

Phone, tablet, and desktop use the same screens. On a phone the tabs sit on the **bottom bar**: Dash, Day, Team (leads only), Inbox, You.

### 11.1 Wordmark

**Pryd** sits above **Hourline**. There is no “owner …” line under it.

### 11.2 Dashboard (one person)

This is the month (or year) view of **one** person’s hours.

- Month menu, **All months** for the whole year, and year **2026, 2027, 2028, 2029, 2030**.
- Summary numbers: awake, productive, personal, travelled, delivery, buffer, plus the day counts the cards show.
- **Daily split** (or monthly split in year view): one column per day or per month. Tap a column to open that day or month. Hover a **color** for that color’s hours.
- **Weekly breakdown** (or monthly breakdown in year view): a sideways table. See section 12.
- **Deep dive:** the seven days of the week you tapped. Tap a day.
- The selected day’s tasks under that.
- **Day map** of that day: the colored bar from wake to sleep. On a phone this row scrolls sideways so the times and the names do not pile on top of each other.
- Download: the **current** dashboard page (CSV, and a print view used as PDF).

An employee’s dashboard is their own. A lead can open someone else from Team; that view is that person’s dashboard, not a cut-down tracker only.

### 11.3 Daily tracker

The working sheet for one date.

- Jump to a date. The calendar is there so you do not have to press “previous day” thirty times. Arrows are the same light color as the text, not black on the dark bar.
- Day status: Working, Half day, Off, Vacation.
- **Wake** and **Sleep**, each with Now and Clear.
- Totals for that day, including travelled and delivery wherever productive, personal, and buffer are shown.
- Day map.
- Task list. Long titles wrap inside the row on a phone; they do not shove the buttons off the card.
- **+ Log task** opens the form. On a phone the time fields stack with space between them. They do not sit on top of each other.
- Edit a task: type (work, personal, break, travel, delivery) can be changed. **Cancel** leaves the task as it was.
- **Now** on End sets Completed.
- Resume and On Hold are the same height as the other buttons in that row.
- If a lead edits someone else’s task or wake/sleep, the row can show **Edited by** that person’s name. If you edit your own row, that line is not shown.

### 11.4 Team (Owner and Admin only)

- Same month / year controls.
- Company totals **only for people whose Hours switch is on.**
- A lead’s buffer is often high. Turn **Hours off** for the Owner, an Admin, or anyone who should not pull the company average. Their own tracker is unchanged. They are only left out of the team sum.
- Daily split, weekly breakdown, and deep dive follow the same idea as the personal dashboard, using the people who are Hours on.
- **By person:** name, role, the day’s status under the name (Working, Half day, Off, Vacation, Not started), Hours on/off, department.
- Access dropdown: Employee or Admin. It is a normal menu, not a broken overlay. **Owner cannot be changed.**
- Remove a member. That does not remove the Owner.
- Click a person to open **their** dashboard and tracker. From a lead’s view of that person, their inbox assignments can be worked as well.
- Department list: add, edit, delete, and the list scrolls.
- Download respects Hours on.

### 11.5 Inbox

There is **no bell**. Everything is Inbox. The number on Inbox is the count of unread notices that matter plus assignments still waiting on you. It updates when **you** load or refresh.

Three groups:

1. **Activity for leads** — someone asked for Admin, or someone started or ended an assignment you can see. Tap a start/end card to open that person’s tracker on that task. Access requests are approved or declined here. After the person has seen a granted request, that card is removed. Other activity is cleared on a schedule so Inbox does not become a forever log. Access requests are kept until they are decided.
2. **Assigned to you** — including Admins. **Start** writes a real task on today’s tracker with start = now and tells the leads (they see it after they refresh). **End / Mark done** closes it and tells the leads the same way.
3. **Team assignments still open or started.** Finished ones are not kept in this list, so it does not grow without limit.

An employee does not get a bell. They get the Inbox number and the assigned card. If Start is missing, the assignment is not in “assigned to you” yet — refresh. The lead’s assign does not appear until the employee’s browser loads again.

### 11.6 Profile (You)

- Display name. This is the name on the team list. It is **not** the email prefix. If the team still shows the email name, the profile name was not saved, or the other person has not refreshed.
- Department. An employee **requests** a change. Owner or Admin approves. A lead can set a department directly.
- Request Admin. The request lands in the leads’ Inbox.
- Sign out.
- No photo upload.

### 11.7 Assign dialog

Owner or Admin. Checkboxes, more than one person. Or a department. Or everyone. The task lands in each person’s Inbox. It is **not** on their tracker until they press Start (or a lead starts it for them).

### 11.8 Login and reset

`/login` and `/reset-password`. Show-password on both.

---

## 12. Weekly breakdown (the table that was hard to read on a phone)

Dashboard and Team both have this block.

On a phone the old table crushed the headings into one word (`WEEKRANGEAWAY…`) and wrapped `Nov 1 – Nov 8` into the next number so it looked like `Nov 0`. That was a width problem, not a wrong date.

**Now:**

- The table is wider than the phone **on purpose**.
- Every heading is its own column: Week, Range, Away (dashboard), Done, Open, Pending, Cancelled, Productive, Personal, Travelled, Delivery, Buffer.
- `Week 1` stays on one line.
- `Nov 2 – Nov 8` stays on one line.
- `43h 9m` stays on one line.
- **Week** stays pinned on the left while you swipe.
- Swipe sideways to see the rest. The line under the title says to swipe.
- Tap a row to open that week’s deep dive (or that month, in year view).
- The selected row is highlighted.

Away = days in that week marked Off or Vacation.  
Done = Completed.  
Open = In Progress or On Hold.  
Pending = Pending.  
Cancelled = the count, not a second copy of the hours.

---

## 13. Edited by

When a lead changes another person’s task, or their wake/sleep, the row stores who did it.

- One line: **Edited by Zaheer.**
- It is the last person who was **not** the owner of that row.
- If you edit your own task, the line is cleared.
- It is not a live feed. It is one field saved with the task. No extra polling.

---

## 14. What is stored (Supabase)

Postgres is the only source of truth. The browser holds a copy until the next save or refresh.

### Tables that matter

| Table | One row is | Kept? |
| --- | --- | --- |
| `companies` | Pryd, owner email | Yes, one row |
| `members` | A person: email, name, role, department, initials, admin request, department request, hours on/off | Yes. `photo_url` is unused (cleared) |
| `invites` | An email that was invited but may not have joined | Until they join |
| `departments` | A department name for Pryd | Yes, editable |
| `categories` | Name + default kind | Yes |
| `statuses` | Pending, In Progress, … | Yes |
| `day_bounds` | One person + one date: wake, sleep, day status, edited by | Yes. This is the day |
| `tasks` | One logged block: name, category, kind, status, start, end, notes, assignment link, edited by | Yes. This is the bulk of the data |
| `assignments` | Work a lead assigned: who, title, state open / started / done | Open and started stay. Done can remain in the table but Inbox hides it |
| `notices` | Inbox cards | Trimmed. Not a forever activity log |
| Auth tables (`user`, `session`, `account`, …) | Login | Yes. One session row per device that signed in |
| `conversations`, `messages` | Old chat shape | **Not used.** Do not build on them |

### Size, in plain numbers

A task row is a few hundred bytes, not a photo.  
10 people × 50 tasks a day × 30 days ≈ **15,000 task rows a month**. That is small for Postgres. A year of that is still small.

What actually costs money on Vercel is **how often the server runs**, not the size of a task. Opening the app once is one bootstrap. Each save is one call. Ten people editing through the day is fine on the free/hobby tier. Ten phones polling every few seconds is not. Hourline does not poll.

Sessions: a person on phone and desktop has two session rows. Leaving both logged in does not create tasks and does not call the server until they use the app.

### Notices, so the table does not grow forever

- On load, notices that are not access requests or assignment start/end are deleted.
- After a lead opens Inbox, start/end cards are marked read and removed on a later load.
- An access request stays until it is approved or declined, then it goes away after the person has seen the result.

---

## 15. What runs when you click

```
Screen
  → store in the browser (design-store)
    → one server function (hourline-api)
      → one write or one read on Supabase
    ← a fresh snapshot for the person who clicked
  → that screen redraws
```

The other browser is unchanged until refresh.

`bootstrapHourline` runs **once per visit**. It is not a recorder of “which section you are looking at.” If that load fails, the app shows that it could not open Pryd. It does not wipe the database. The next successful open reads the same rows.

Idle tabs do not call this.

### Main writes

| You press | Server function | What is written |
| --- | --- | --- |
| Save task | `saveTaskFn` | Upsert `tasks`. If this closes an assignment, mark it done and notice the leads |
| Delete task | `deleteTaskFn` | Delete that row if you own it or you are a lead |
| Wake / sleep / day status | `setBoundFn` | Upsert `day_bounds`. Sleep closes leftover In Progress |
| Assign | `assignWorkFn` | One assignment per person |
| Start assignment | `startAssignmentFn` | State started, a tracker row with start = now, notice leads |
| Mark done | `completeAssignmentFn` | End time, state done, notice leads |
| Invite | `inviteEmployeeFn` | Invite row + one email |
| Request / decide Admin | `requestAdminFn` / `decideAdminFn` | Notice, then role. Owner never changes |
| Hours on/off, remove, set role | team functions | `members` only |
| Profile | `updateProfileFn` | Name. Employees store a department **request**, not a silent change |

---

## 16. Files, and why they exist

| Path | Why |
| --- | --- |
| `src/lib/hour-math.ts` | All hour rules. If this is wrong, every chart is wrong |
| `src/lib/hour-math.test.ts` | Locks the examples: overlap, cancelled inside work, open task, wake without sleep, hold/resume |
| `src/lib/day-status.ts` | Working, half, off, vacation, not started |
| `src/lib/hourline-api.ts` | Every company write and the permission checks |
| `src/lib/hourline-config.ts` | Owner email, Pryd, default categories, statuses, departments |
| `src/lib/design-store.ts` | The in-memory copy and which tab is open |
| `src/lib/mail.ts` | Gmail SMTP for invite and reset |
| `src/lib/auth/` | Sessions. The browser never holds the database password |
| `src/components/dashboard-screen.tsx` | Personal dashboard, including the weekly table |
| `src/components/team-screen.tsx` | Team dashboard and the same weekly table |
| `src/components/tracker-screen.tsx` | The day sheet |
| `src/components/inbox-screen.tsx` | Inbox |
| `src/components/day-map.tsx` | The colored day bar |
| `src/components/daily-split.tsx` | The column chart |
| `src/components/day-calendar.tsx` | Pick a date. Empty days are marked too |
| `migrations/*.sql` | Tables. Applied on deploy when `DATABASE_URL` is set |
| `src/components/chat-screen.tsx` | Leftover file. **Not in the product** |
| `src/lib/app-data/` | Scaffold from the app template. **Not Pryd’s data** |
| `src/lib/multiplayer/` | Scaffold. **Not used** |

Do not edit `src/routeTree.gen.ts` by hand. The router generates it.

---

## 17. Deploy

GitHub `main` on `zach-farooqi/hourline` is what Vercel builds.

A deploy that says **Error** in about 10 seconds did not ship. The live site stays on the last **Ready** row. That is why a phone can still show an old layout after a push.

The build command is `vite build`, then migrations. Migrations do nothing if `DATABASE_URL` is missing. On Vercel it is set, so pending SQL files run once and are recorded in `_migrations`.

Environment that must stay set on Vercel:

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Supabase Postgres connection string |
| `BETTER_AUTH_SECRET` | Session signing |
| `BETTER_AUTH_URL` | `https://hourline-phi.vercel.app` |
| `SMTP_USER` | The Gmail address that sends mail |
| `SMTP_PASS` | That Gmail account’s app password |
| `VITE_AUTH_ENABLED` | `true` on the real site |

Never put the database password in the GitHub repo.

---

## 18. Cost, stated simply

| Thing | Cost in this version |
| --- | --- |
| Email + password login | Included. No Google bill |
| Invite email and forgot-password email | Gmail. No per-mail fee at this volume |
| Tasks, even 50 a person a day | Negligible storage |
| Two devices left logged in | Two session rows. No traffic until they use the app |
| Assign, start, end, edit | One function call each |
| Hours on/off | One small write. Not a polling loop |
| Travel and delivery fields | Two numbers on the same day row. Not new tables |
| Edited by | One text field on the save you already do |
| Day status | One text field on the day |
| Chat, photos, live presence | **Not built.** Those are the features that would grow storage or keep Vercel awake |

Ten people, phones and desktops, opening the app, logging the day, and refreshing to see each other, is the intended load.

---

## 19. If a number looks wrong

Check in this order:

1. Is there a **wake**? Without it the day is Not started and the buffer cannot be trusted.
2. Is sleep empty on a **past** day? Awake stops at the last task, not at “now.”
3. Is the day **Off** or **Vacation**? Totals are forced to 0.
4. Are two work blocks overlapping? They count once.
5. Is the personal or break block inside the work block? It is removed from productive.
6. Is the trip logged as **Travel** or **Delivery**? It is not productive unless a work task covers that time.
7. Did you expect “travel only”? That number is not shown. **Travelled** is the full block.
8. Is Hours **off** for that person? They vanish from the **team** sum. Their own dashboard is unchanged.
9. Is the other screen stale? Refresh.

The balance to re-check:

```
awake = productive + personal + travel fill + delivery fill + buffer
```

Travelled and Delivery on the labels are the full blocks, so they will **not** fit into that equation as extra addends. That is correct.
