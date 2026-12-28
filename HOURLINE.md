# Hourline

A complete guide to the Pryd time tracker. Written so a person who does not write code can still understand what the product does, what it refuses to do, and where every piece lives.

This describes the app as it is on the `main` branch. It is not a plan and it is not the older Dayline product. Dayline was left alone. Hourline is a new product with the same kind of idea: a person logs the day from wake to sleep, and a company can see the team.

If a number of rows is mentioned, that number was true on 22 December 2026 and will have changed as people keep logging. The rules below do not change when the row count changes.

---

## 1. What it is, in one page

Hourline is a website. There is no iPhone app and no Android app. People open it in a phone browser or a computer browser.

Two layers sit in the same product:

1. **A personal day tracker.** Every person has one. They set wake and sleep, then log blocks of time: work, personal, break, travel, and delivery. Overlaps and gaps are normal.
2. **A company layer for Pryd.** An Owner and Admins invite people, assign work, approve Admin access, approve department changes, and look at team hours.

The company name stored in the app is **Pryd**. The product name on the screen is **Hourline**.

The site people use is [https://hourline-phi.vercel.app](https://hourline-phi.vercel.app).

Three companies hold the product. None of them is WordPress.

| Place | What it is | What a layman should picture |
| --- | --- | --- |
| GitHub, private repo `zach-farooqi/hourline` | The recipe. Every screen and every rule is text in this repo. | A locked folder of instructions. Signed-out visitors see a fake “page not found”, even when the file exists. Sign in as **zach-farooqi**. |
| Vercel, project that serves `hourline-phi.vercel.app` | The kitchen. When `main` changes, Vercel builds the site and serves it. | The website host. Opening a page is one visit. An idle phone in the background does not keep calling Vercel. |
| Supabase, project **Hourline**, Postgres 17, region us-east-1 | The filing cabinet. People, days, and tasks are rows. | The database. The public Supabase key cannot read it. Only the Vercel server can. |

The browser never talks to the database directly. The page asks the Vercel server. The server checks who is signed in, then reads or writes Postgres.

---

## 2. Words this app uses

These words have exact meanings. Mixing them up is how the hours look “wrong” when they are not.

| Word | Meaning |
| --- | --- |
| Wake | The time the person says the day started. A clock time like `10:00`, not a task. |
| Sleep | The time the person says the day ended. Also a clock time. |
| Awake | The length from wake to sleep. If sleep is empty and the date is today, awake runs until now, or until the last task ends if that is later. |
| Task / block | One named stretch with a start and, usually, an end. |
| Category | The label in the menu, such as Operations or Travel. Each category has a default type. |
| Type / kind | How that one block is counted: work, personal, break, travel, or delivery. Changing the type on one task does not change the category, and does not change other tasks. |
| Productive | Work time, after overlaps are merged and after personal time and breaks inside that work are cut out. |
| Personal | Personal blocks and break blocks, merged so overlapping ones count once. |
| Time travelled | The full length of travel blocks. It does **not** shrink when the person also worked or did personal things during the trip. |
| Delivery | The full length of local delivery blocks (a UPS run, rice bags, pallets). Same idea as travel: the full block stays, even if work happens during it. |
| Buffer | Awake time with nothing else filling that minute. Nobody picks “buffer” from a menu. The app invents it. |
| Open task | A block with a start and no end. On today it runs until now. On a past day it adds **zero** minutes until someone types an end. |
| Status | A label: Pending, In Progress, Completed, On Hold, Cancelled. Status is not a delete. Cancelled time still counts. |
| Day status | A label on the whole date: Working, Half day, Off, Vacation. Different from task status. |
| Not started | Shown under a name when that date has no wake and the day is still “working”. It is not stored as its own value. |
| Lead | Owner or Admin. They can see the Team tab and other people’s trackers. |
| Hours on / Hours off | A switch on the team list. Off means that person’s hours are left out of the **team charts only**. Their own tracker is unchanged. |
| Inbox | Cards and assigned work. There is no separate bell. The number sits on Inbox. |
| Assignment | Work a lead handed to someone. It is not on the tracker until someone presses Start. |
| Edited by | One line on a task or a day when a **lead** changed someone else’s row. If the person later edits their own row, that line is cleared. |

---

## 3. Who can do what

There are three roles. The database refuses any other role.

| | Owner | Admin | Employee |
| --- | --- | --- | --- |
| Own tracker, dashboard, inbox, profile | Yes | Yes | Yes |
| Team tab | Yes | Yes | No |
| Open another person’s tracker, dashboard, and inbox | Yes | Yes | No |
| Edit another person’s tasks, wake, sleep, or day status | Yes | Yes | No |
| Assign work | Yes | Yes | No |
| Invite, cancel an invite | Yes | Yes | No |
| Add, rename, delete departments | Yes | Yes | No |
| Change someone’s role between Employee and Admin | Yes | Yes | No |
| Approve or decline Admin requests and department requests | Yes | Yes | No |
| Turn Hours on or off for the team charts | Yes | Yes | No |
| Remove a person | Yes, except the Owner and except themselves | Same | No |
| Change the Owner into an Admin or Employee | Nobody | Nobody | Nobody |
| Delete the Owner | Nobody | Nobody | Nobody |
| Ask to become Admin | No, already above employee | No | Yes, from Profile |
| Change own department immediately | Yes | Yes | No. They can request it. A lead must approve. |
| Add, rename, or delete a **custom** category or status | Yes | Yes | Yes |
| Rename or delete a **built-in** category or status | No | No | No |
| Change the default type of a built-in category | No | No | No |

The first person who can create Pryd is the email hard-coded as the owner: `farooqi.zaheer@gmail.com`. If that inbox signs in while no company exists, the app creates Pryd, makes them Owner, department CEO, and seeds the lists below. Any other email, with no invite, sees a waiting message: ask an Owner or Admin to invite this email.

There is one company in this version. The app does not support a second company in the same database.

---

## 4. How a person gets in

### Create the company

1. Open the site.
2. Sign in or create an account with `farooqi.zaheer@gmail.com`.
3. Password must be at least 8 characters.
4. The app creates Pryd if it does not exist yet.

### Invite someone

1. A lead opens Invite.
2. They type a display name, an email, and a department.
3. The app stores an invite row and tries to email a link to the login page.
4. The person creates an account with **that same email** and a password of 8 or more characters.
5. On first sign-in the app finds the invite, creates their member card, and deletes the invite.
6. Their display name is the name the lead typed. If that was blank, it uses the name from sign-up, then the part of the email before `@`.

If the email is already a member and the lead types a new display name, the app updates the name and does **not** send another invite. If they are already a member and the name is blank, nothing is sent and the reason is “already a member”.

If an invite for that email already exists, a new invite row is not added. A new name and department update the existing invite, and the email is sent again.

Cancel invite deletes that invite row. It does not delete a person who already joined.

### Email

Mail is sent only for two things: the invite, and forgot-password.

The server tries, in this order:

1. Gmail (or any SMTP host) if `SMTP_USER` and `SMTP_PASS` are set on Vercel. Default host is `smtp.gmail.com`, port 465. The From line is `MAIL_FROM`, or `Hourline <that gmail>`.
2. Otherwise Resend, if `RESEND_API_KEY` is set. The From address stays on Resend’s test sender unless `RESEND_FROM` is an address at `prid.io`.
3. If neither is set, the invite is still saved, but the email is not sent. The screen can say the mail failed.

The link in the email points at the public site (`BETTER_AUTH_URL`, or the Vercel production URL, or `https://hourline-phi.vercel.app` if those are missing).

Invite mail does not create the password. The person chooses it on the login page.

### Forgot password

1. On login, the person asks for a reset and types an email.
2. The app always answers “ok”, even if that email is not a user. That is on purpose, so a stranger cannot use the form to discover who has an account.
3. If the email exists, older reset rows for that user are deleted, a new random token is created, and only a hash of the token is stored. The email contains the raw link. The link dies in **one hour**.
4. They open `/reset-password?token=...`, type a new password of 8 or more characters, and the hash on the account is replaced. The reset row is marked used.
5. A bad or expired link says the link is invalid or expired. It does not reveal whether the email exists.

### Sign-in details that are easy to miss

- Show-password is on the login and reset screens.
- Google sign-in is not the path this product uses. The waiting copy still mentions Google in one error string if an account has no email. Normal use is email and password.
- One login can have many sessions. Phone and desktop are two rows in `session`. A session does not create tasks by itself.
- If sign-in hangs for about 8 seconds, the screen offers “Go to sign in”.
- Signing out ends that browser’s session. It does not delete tasks.
- Profile pictures are not saved. `photo_url` is always written as empty. The circle shows initials: two letters from the first and last word, or the first two letters of a single name. A blank name becomes `?`. Circle colors rotate through six fixed colors.

---

## 5. What the screen is made of

After sign-in, the shell is the same for everyone. Dark background (`#111210`), off-white text (`#eceae4`). Titles use the Newsreader font. Everything else uses Inter. That pairing is the whole type system. There is no light mode.

Tabs:

| Tab | Who sees it |
| --- | --- |
| Dashboard | Everyone |
| Daily tracker | Everyone |
| Inbox | Everyone. A number badge is unread inbox cards plus assigned work that is still “open” for the signed-in person. |
| Team | Owner and Admin only |

There is no Chat tab. If something in memory still says “chat”, the shell sends the person back to Dashboard.

The top bar also has:

- The Hourline wordmark, with Pryd above it.
- A year menu: **2026, 2027, 2028, 2029, 2030**. No other years.
- A month menu, including **All months** for that year. All months switches the ledger from “this month” to “this year”.
- Download.
- Assign and Invite, for leads only.
- The person’s initials, which open Profile.

Leads can open another person. That person’s dashboard, tracker, and inbox are what the lead sees until they leave. An employee never gets another person’s id, even if they tamper with the page. The server checks the role again.

The page does **not** refresh by itself. A lead can assign work and the employee will not see it until they refresh, switch tabs in a way that reloads, or do something that reloads the snapshot. The same is true in the other direction: when the employee starts or ends assigned work, the lead sees it after their next load.

---

## 6. How a day is counted

This is the rule the rest of the app obeys. Hours are **not stored**. Wake, sleep, and each block are stored. The numbers are calculated when the page opens.

### The pieces

A block needs a start. Without a start it adds nothing.

- If it has an end, the length is end minus start.
- If the end clock is earlier than the start clock, the block crosses midnight and stays on the **wake date**. Example: 21:00 to 01:00 is 4 hours on the day it started, not a new day.
- If the end is empty and the date is **today**, the block runs until the current clock.
- If the end is empty and the date is **not today**, the block adds **zero** until someone types an end. The list can still show “– now”. That label is not the same as counted minutes.

Work blocks that overlap are **unioned**. Two hours of work on top of each other count as one hour, not two.

Personal blocks and break blocks are also unioned with each other. Then that whole personal/break shape is **cut out of productive**. A lunch inside a work block is not productive. A second work block inside another work block adds nothing extra.

Cancelled is only a label. If the block is work and it has a start and an end, those minutes stay inside productive. A cancelled work block that sits entirely inside another work block adds **zero extra**, because of the union. The screens still show a cancelled **count**, and on the chart hover they also show cancelled **time**. That cancelled time is already inside productive. Do not add it on top.

Pending work is the same idea: it still sits in the hour math if it has times. The hover line also shows pending time and a count, so a person can see work that is logged but not finished. Pending with no end on a past day adds zero until an end exists.

On Hold is a finished interval. Resume does not extend the old block. It creates a **second** block starting now, status In Progress, empty end. The day unions them and then cuts out breaks.

### Awake

Awake starts at wake. If wake is empty, awake is zero and the other shown totals that depend on the window are zero. Tasks can still be saved. They will not fill the bar until wake exists.

If sleep is set, awake ends at sleep. If sleep is earlier than wake, it is treated as the next morning.

If sleep is empty and the date is today, awake ends at now, or at the last task end if that is later.

If sleep is empty and the date is in the past, awake ends at the last task end. If nothing ended after wake, awake is zero.

Setting sleep does one extra thing: every **In Progress** task that day with no end is closed. End becomes the sleep time, status becomes the built-in Completed. Clearing sleep later does **not** reopen those tasks. They stay completed.

### Travel and delivery, the part that confuses people

Travel is “I was on the road for this whole stretch”, including a trip to another city.

Delivery is “I went out locally to drop something”, such as 20–30 minutes to UPS, or driving rice bags or pallets in the same area. It is not a trip to another city. It is its own type so it is not mixed into productive and not mixed into travel.

Both types follow the same shape:

- The **card** named Time travelled is the full travel block. Work during the drive does not shrink it.
- The **card** named Delivery is the full delivery block. Work during the delivery does not shrink it.
- Work during that time is also counted in Productive.
- Personal or break during that time is also counted in Personal.
- The colored **bar** must not paint the same minute twice. So the bar paints productive first, then personal, then the travel minutes that are not already painted, then the delivery minutes that are still left, then buffer.
- Because the travel card is the full trip and the bar only paints the leftover, **do not add the cards together** and expect them to equal Awake. The screen says this when travel or delivery is greater than zero.

The balance that always holds is:

**Awake = Productive + Personal + travel-left-on-the-bar + delivery-left-on-the-bar + Buffer.**

Personal here already includes breaks.

When there is no travel and no delivery, that sentence becomes the simpler one: Awake = Productive + Personal + Buffer.

### Example 1. The original overlap example

- Work 10:00–14:00
- Nested work 12:30–13:00 (adds nothing; it is inside the first work block)
- Another work 13:00–15:00 (extends productive to 15:00)
- Personal or lunch 13:00–13:30 (cut out of productive)

Productive is 10:00–13:00 and 13:30–15:00, which is 4 hours 30 minutes, not the sum of the three work blocks. The lunch is personal. Anything awake with no block is buffer.

### Example 2. A trip where work happens inside the drive

Leave New York 10:00, arrive Philadelphia 14:00. That is one Travel block, 4 hours.

During it:

- Calls 10:20–11:30 (work)
- Documents 12:00–16:00 (work) — this continues after arrival
- Web design 13:40–15:00 (work)

Time travelled stays **4 hours**. It does not become 4 minus the calls. Productive is the union of the work blocks, with any personal or break cut out. The bar paints the work, and only paints travel in the gaps of the trip that were not work or personal.

### Example 3. A long day with two trips

- Travel 05:00–12:00 (7 hours)
- Work call 10:00–11:00
- Personal 13:00–13:30
- Work, searching a store, 14:00–16:00
- Travel 18:00–00:00 (6 hours, overnight on this same date)

Time travelled is **13 hours** (7 + 6). There is no second number called “travel only”. That second number was removed because it was confusing. Productive is the call plus the store search, unioned, which do not overlap, so 1 hour + 2 hours. Personal is 30 minutes. Awake depends on wake and sleep. Buffer is whatever awake time is not filled by productive, personal, or the unpainted part of the trips.

### Example 4. A local delivery

Drive to UPS 20 minutes, category Delivery. Then start a new work task at the workplace.

Delivery card: 20 minutes. That 20 minutes is not productive. The work task after arrival is productive. If the person also logged a work call during the drive, the call is productive **and** the delivery card stays 20 minutes.

### Off, vacation, half day

| Day status | What the totals do | What happens to the tasks |
| --- | --- | --- |
| Working | Normal math | Kept |
| Half day | Normal math. The label is only a label. | Kept. Log wake and the real tasks. |
| Off | Every shown total becomes 0, including awake | Kept. Not deleted. |
| Vacation | Every shown total becomes 0 | Kept. Not deleted. |

A lead or the person can mark a **range** of dates, up to 62 days, as off, vacation, half, or working. The range writes the day status only. It does not wipe wake, sleep, or tasks. If the two dates are backwards, the app swaps them.

On the team list, Off, Vacation, and Half day win over a wake time. If none of those is set and wake exists, the line says Working. If none of those is set and wake is empty, the line says **Not started**.

The calendar paints every date, including dates with no entry:

| Dot | Color | Meaning |
| --- | --- | --- |
| Working | olive `#9aaa6a` | Wake or a started task, or the day status is working |
| Half | purple `#8a7eb0` | Half day |
| Off | clay `#b07a6a` | Off |
| Vacation | blue `#4f8aa8` | Vacation |
| No entry | dusty rose `#a68b9a` | Nothing logged and no special day status |

The selected day is a light circle, so its text is dark. The dot under the number still shows the status.

---

## 7. Daily tracker

This is the sheet for one person and one date. A lead who opened someone else is editing that person’s sheet. Their own name is stored in “Edited by” on the rows they change.

### Picking the date

- Previous and next day arrows.
- A calendar. Monday is the first column. Arrows move a month. Tap a number to jump there. This exists so nobody has to click “previous” thirty times to reach the 1st.
- The year and month menus in the top bar also move this date. The day-of-month is kept when it exists. 31 January becomes 28 or 29 February, not a crash.

### Wake and sleep

Two time fields, each with a **Now** button. Now writes the current clock. Empty is allowed.

### Day status

Working, Half day, Off, Vacation, plus a way to apply one of those across a date range. The helper text says Off and Vacation keep hours at 0, and Half day is a label while logged time still counts.

### The numbers

Six cards: Productive, Personal, Time travelled, Delivery, Buffer, Awake.

Under them, either the “do not add the cards” sentence (when travel or delivery is above zero) or the simple balance sentence.

### The day map

A sideways bar of the awake window. Colors, in paint order:

| Color | Hex | What it paints |
| --- | --- | --- |
| Productive | teal `#6aa89e` | Work after personal and breaks are removed |
| Personal | gold `#c4a06c` | Personal and break |
| Time travelled | muted plum `#9a6b84` | Travel minutes not already painted |
| Delivery | olive `#7d8a3e` | Delivery minutes not already painted |
| Buffer | gray `#7a776f` | The rest of awake |

The map scrolls sideways on a phone so the hours on the axis are not crushed into the task names. The same scroll behavior is used on the weekly tables.

### The task list

Each row shows the clock range, the title (two lines, then it clips), notes if any, “Edited by …” if a lead last saved it, the category chip in the type color, the length chip, and the status chip.

Status colors, kept dull on purpose so they are not the same as the hour colors:

| Status | Color |
| --- | --- |
| Completed | warm gray `#a8a49c` |
| In Progress | blue-gray `#7d8b96` |
| On Hold | brown `#8b7364` |
| Pending | faint gray `#6e6b64` |
| Cancelled | red `#c45c4a` |

Hold and Resume are the same small height as the other chips. Hold writes the end as now and sets On Hold. Resume adds a new In Progress block starting now. The old block stays.

Tap a row to edit. The editor can change the title, the category, the **type** (and it shows the current type, and the type can be changed), the status, the start, the end, and the notes. End has a Now button. Pressing Now on the end sets the status to Completed. Cancel on the editor closes it and saves nothing. Delete removes that one task. Deleting a task does not delete the person, and it does not rewrite the team list except that the hours and the done-count drop because the task is gone.

A new task starts from the add control on this screen. Category, type, and status menus can add a custom item. Built-in items cannot be renamed or deleted. Picking one menu closes the previous menu. A new category asks for its default type at the same time. The type on a task is still free to differ from that default later.

Break is a type, not a third hour bucket. In the math, break is personal. The chip color for a break task follows the personal gold, unless the task’s own kind says otherwise. The category chip uses the task’s kind first, then the category’s kind.

---

## 8. Dashboard

This is one person’s month, or one person’s year if All months is selected. A lead viewing someone else sees that person’s dashboard, not a mix.

### Monthly ledger, or Year ledger

The big numbers for the selected month, or for all 12 months: productive, personal, time travelled, delivery, buffer, awake. Counts sit with them: done, open, pending, cancelled.

Open means status In Progress **or** On Hold. Pending means status Pending. Cancelled is a count of cancelled tasks. Those cancelled minutes are still inside productive if they were work.

Away days in the breakdown mean dates marked Off or Vacation.

### Daily split

A bar for each day in the month, or a rolled-up bar for each month in the year. Hover or tap a bar. The line shows the date, then:

- Productive hours and how many productive tasks
- Personal hours and how many personal tasks
- Buffer hours
- Time travelled hours
- Delivery hours
- Cancelled hours and how many cancelled tasks
- Pending hours and how many pending tasks

The bar itself is painted with the same five hour colors. Cancelled time is named in the hover line. It is not a sixth stripe, because those minutes are already inside productive.

### Weekly breakdown

In a month view, each row is a week, Monday to Sunday. Tap a week and that week stays highlighted. Deep dive under the table shows that week’s seven days, not some other week. Tap week 1, see week 1. Tap week 2, see week 2. Same for week 3, 4, and a short week 5 when the month has one.

In a year view, each row is a month. Tap a month and the ledger switches to that month so its weeks appear.

The table is wide on purpose. On a phone it scrolls sideways. It does not stack into cards. The Week column stays put while the rest slides. Columns are Week, Range, then the hour columns, then Done, Open, Pending, Cancelled. Text does not wrap into the next number.

### The day’s tasks

Under the breakdown, the selected date’s blocks are listed again, shorter than the tracker, so the dashboard can be read without leaving it.

---

## 9. Team

Only Owner and Admin. This is the same shape as the personal dashboard, with three differences.

1. The hours are the **sum of each counted person**. Each person is unioned inside their own day first, so one person’s overlapping work is not double-counted. Then those daily totals are added across people. Two people working the same hour both count. That is correct. They are two people.
2. A person with **Hours off** is left out of those sums and out of the bars. They still appear in the list at the bottom, dimmed. Their own tracker is not zeroed.
3. The bottom list is every person: initials, name, department, the day-status line (Working, Half day, Off, Vacation, or Not started), their totals for the period, and buttons.

Buttons on each person:

| Button | What it does |
| --- | --- |
| Hours on / Hours off | Only the team charts. Default is on. The Owner can turn their own hours off if their buffer would dwarf the team. They cannot remove themselves. |
| Open | Opens that person’s dashboard. |
| Their tracker is reached from the dashboard or by the tracker tab while they are the opened person. |
| Inbox | Opens that person’s inbox, so a lead can start or see that person’s assigned work. |
| Role menu | Employee or Admin. The Owner row has no menu that can change Owner. |
| Remove | Deletes that person’s tasks, day rows, assignments, and notices, then the member card. Does not delete the Owner. Does not delete the lead who clicked it. The login account can still exist. Without a new invite, that email cannot get back in. |

The weekly table and the daily split follow the same tap-a-week and sideways-scroll rules as the personal dashboard.

---

## 10. Inbox

The badge on the tab is:

- unread notices of these kinds: admin request, department request, admin decision, department decision, assignment started, assignment completed
- plus assignments for **the signed-in person** that are still state `open`

There is no bell icon. If a lead is looking at someone else’s inbox, the title says whose inbox it is.

What can appear:

| Card | Who gets it | What happens next |
| --- | --- | --- |
| Assigned work, still open | The person it was assigned to | **Start** writes a work task on their tracker for the current date, start = now, status In Progress, category = the first work category by name. Assignment becomes `started`. Other leads get an inbox card: “{name} started {title}”. |
| Assigned work, started | The person | Ending the task on the tracker, or completing it from the assignment, sets the assignment to `done`, closes the open task, and tells the other leads “{name} completed {title}”. |
| Admin request | Every lead | Approve makes them Admin. Decline leaves them Employee. The request card is deleted. The person gets a decision card. |
| Department request | Every lead | Approve moves them. Decline keeps the old department. The request card is deleted. The person gets a decision card. |
| A decision card | The person who asked | Informational. |

Done assignments are hidden from the inbox list so it does not grow forever. The done rows can still exist in the database.

When the person next loads the app, notices that are already marked read **and** are a decision, a start, or a completion are deleted. Access-request cards are deleted when the lead decides, not by a midnight job. There is no 12:00 a.m. wipe of the whole inbox.

Opening Inbox marks that person’s notices read.

A lead does not get a card for an action they did themselves. If the Owner starts a task while viewing an employee, the other admins are notified, not the Owner.

Nothing here is email. Inbox is inside the website only.

---

## 11. Assign

Leads only. One dialog.

- Title, required. Blank does nothing.
- Notes, optional.
- Due date, optional.
- Who: one or more people with checkboxes, or a department, or everyone.
- One assign to five people creates five assignment rows that share one group id, so the batch is one action. Each person still has their own start and their own end.
- The target label is “Everyone · N”, or the department plus a count, or one person’s name, or “N people”.

Assign does not put a block on the tracker. The tracker changes when someone presses Start.

---

## 12. Profile

- Display name. This is `members.name`, the name on the team list. It is not the email, and it is not whatever the login screen stored at sign-up if a lead already set a name. Saving a new name also refreshes the initials.
- Department. A lead’s change is immediate. An employee’s change becomes a request. If they pick their current department again, a pending request is cleared.
- Request Admin, for employees only.
- No photo upload. The control was removed. Initials only.
- Sign out.

---

## 13. Lists that ship with Pryd

Created the first time the owner signs in. Later edits are whatever the company has saved. On 22 December 2026 the live database had extra categories beyond this seed (Content Creation, Web App, Web Designing) and 17 departments. Those extras are data, not a second product.

### Categories and their default type

| Name | Default type |
| --- | --- |
| Operations | work |
| Admin | work |
| Marketing | work |
| Personal | personal |
| Break | break |
| Travel | travel |
| Delivery | delivery |

Work is productive. Personal and break are the personal bucket. Travel and delivery are their own cards.

A custom category can be renamed, retyped, or deleted. Deleting one moves its tasks onto the built-in work category (Operations, unless that row was changed). Built-in categories stay.

### Statuses

Pending, In Progress, Completed, On Hold, Cancelled.

A custom status can be added or deleted. Deleting one moves its tasks back to Pending. The five built-ins stay. Sleep’s auto-close looks for the original Completed id, not for a custom status that happens to be named Completed.

### Departments

Leadership, CEO, HR, Sales, Manager, Operations, Marketing, Finance, Engineering, Product, Design, Customer Success, Content, Legal, Accounting, Warehouse, Business Development.

Leads can add, rename, and delete. The list scrolls. Rename also renames that department on members and on unused invites. Delete moves those people and invites to another department, or to Operations if none is left. Two departments in the same company cannot share a name when case is ignored.

---

## 14. Download

Download follows the page you are on. It does not email a report.

- A person’s day, as HTML opened for printing (the browser’s print dialog can save a PDF) and as CSV.
- A person’s month, same two formats.
- The team’s month, same two formats, for leads.

CSV is a spreadsheet. The print view uses the same dark colors and the same two fonts. It is not a separate designed PDF engine. If a phone blocks the download, the print dialog is the fallback.

---

## 15. What is saved, and what is only calculated

Saved:

- The login, the password hash, the sessions, the reset-token hash.
- The company row, the member card, invites.
- Departments, categories, statuses.
- Wake, sleep, day status, and who last edited that day.
- Each task: title, date, start, end, category, status, type, notes, link to an assignment, who last edited it.
- Assignments and inbox notices.

Not saved:

- Productive, personal, buffer, awake, travel, and delivery **numbers**. They are math.
- Profile photos.
- A running log of every click.
- GPS, screen recording, mileage, receipts, or social stats.
- Chat, in the product people use. See the leftover section.

A task is a few hundred bytes of text. The whole database was about 12 MB on 22 December 2026, and most of that is Postgres itself, not the 197 tasks that existed then. Ten people logging about 50 tasks a day is on the order of 15,000 task rows a month. That is small for this database.

What costs attention on Vercel is how often the server runs, not the size of a task. Opening the site is one read. Each save is one write. Leaving the site open in the background does not keep a live connection and does not record location.

---

## 16. What happens the moment someone opens the site

The server function is named `bootstrapHourline`. It is not a second product and it does not record “which section they looked at”.

It does four things:

1. Checks the session.
2. If this login has no member card, it either creates Pryd (owner email only), joins from an invite, or returns a waiting message.
3. Deletes that person’s already-read decision, start, and completion notices.
4. Returns one snapshot: people, tasks, days, categories, statuses, departments, assignments, notices, invites.

If this function failed, the page would not load the company. The database would not be wiped. The rows would sit there until a later successful load. A failed save returns the previous snapshot and does not half-apply a different person’s data, because every write is checked against the company and the role first.

Other server actions, each one a single save, not a poll:

`saveTask`, `deleteTask`, `setBound` (wake, sleep, day status), `setAwayRange`, `inviteEmployee`, `cancelInvite`, `assignWork`, `startAssignment`, `completeAssignment`, `requestAdmin`, `decideAdmin`, `promoteAdmin`, `removeMember`, `setCountInTeam`, `updateProfile`, `decideDepartment`, `markNoticesRead`, `addCategory`, `setCategoryKind`, `renameCategory`, `deleteCategory`, `addStatus`, `deleteStatus`, `addDepartment`, `renameDepartment`, `deleteDepartment`, `requestPasswordReset`, `resetPassword`.

`sendMessage` also exists. The screens people use do not call it. See leftovers.

---

## 17. The database, in plain language

Full column-by-column notes are in [DATABASE.md](./DATABASE.md). The short version:

| Table | One row is |
| --- | --- |
| `user`, `account`, `session`, `verification` | The login system (Better Auth). Passwords are hashes. |
| `password_resets` | One forgot-password link, hashed, one hour, single use. |
| `companies` | Pryd. |
| `members` | The Pryd card. One login, one company. Role, department, initials, color, Hours on/off, pending department, pending Admin flag. |
| `invites` | Someone who has not joined yet. |
| `departments`, `categories`, `statuses` | The editable lists. |
| `day_bounds` | One person, one date: wake, sleep, day status, edited by. |
| `tasks` | One block. |
| `assignments` | One assigned piece of work for one person. |
| `notices` | One inbox card. |
| `conversations`, `conversation_members`, `messages` | Old chat tables. Not used by the screens. |
| `_migrations` | A checklist of schema files already applied. Not product data. |

`user.id` and `members.user_id` and `tasks.person_id` are the same person. The link from a task to a category is kept by the server. Postgres does not draw a foreign-key arrow for every one of those.

Row level security is on. The anon key cannot read the tables. That is intentional.

---

## 18. What this version does not do

These were talked about and then left out, or were never built. They are not hidden buttons.

- No live refresh and no green/yellow/red “online” dot.
- No chat in the product people click. Text chat code and tables remain, unused.
- No images, audio, or files in messages.
- No profile photos.
- No email when a task is assigned, started, or finished. Email is invite and password reset only.
- No payroll, GPS, screen capture, mileage, route memory, expenses, or social-media stats.
- No second company.
- No native app.
- No automatic midnight delete of tasks or of all notices.
- No Google or X login as the supported path.
- Years before 2026 and after 2030 are not in the menu.
- An open task from yesterday does not keep counting today. It stays on yesterday and adds no minutes until it has an end.

---

## 19. Things in the project that look like features and are not

Included because leaving them out makes the next reader think the app does something it does not.

| Thing | The truth |
| --- | --- |
| `src/components/chat-screen.tsx` and `sendMessage` | Built earlier. The shell forces the chat tab back to Dashboard. Do not demo chat. |
| `conversations` and `messages` rows already in Supabase | Leftovers from that chat. Seven conversation shells and one message were present on 22 December 2026. The hour math ignores them. |
| `photo_url` column | Always saved as empty. Migration `0007` cleared old photos. |
| `src/lib/mock.ts` | Old sample people and a frozen design clock (`2026-08-24`, `17:30`). The live site uses the database. The sample is not the team. |
| `allocatedPercents` in the hour math | An older helper that only splits work, personal, and buffer. The bars use the newer timeline, which includes travel and delivery. |
| Connector types for Google Drive, Gmail, Outlook, Teams | Types copied from the app template. Hourline does not connect those products. |
| `migrations/auth/0001_auth.sql` | A duplicate of the auth schema. The migrator does not run files inside subfolders. The real file is `migrations/0001_auth.sql`. |
| Preview and design-store comments that say “not live” | Historical. The deployed site is the live site when Vercel and Supabase env vars are set. |
| A waiting sentence that mentions “Use Google or email sign-in” | Shown only if a login row has no email. Normal accounts have an email. |

---

## 20. How a change reaches the website

1. The source is committed on `main` in `zach-farooqi/hourline`.
2. Vercel is connected to that repo and that branch. A push starts a build.
3. The build runs the database migrations that have not been applied yet, then builds the site.
4. If the build fails, the previous live site stays up. A red row on Vercel does not erase Supabase.
5. Environment variables live on Vercel, not in the git repo. The important ones are the database URL, the auth secret and auth URL, and the mail settings (`SMTP_USER`, `SMTP_PASS`, and optionally `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`). Resend is the fallback if SMTP is not set.

Do not put the database password or the SMTP password in a markdown file or in git.

---

## 21. How to read the other notes

| File | Use it for |
| --- | --- |
| This file, `HOURLINE.md` | The whole product in plain language. Start here. |
| [DATABASE.md](./DATABASE.md) | Every table and column, plus the 22 December 2026 snapshot. |
| [HOW-TO-TEST.md](./HOW-TO-TEST.md) | A click-by-click test script. |
| [CODE-GUIDE.md](./CODE-GUIDE.md) | Which source file does what. Older than this guide. If they disagree, trust this guide and the code. |
| [COMPLETE-NOTES.md](./COMPLETE-NOTES.md) | An earlier long note. This guide replaces it as the one to hand to a person. |
| [FROM-SCRATCH-PROMPT.md](./FROM-SCRATCH-PROMPT.md) | A prompt that was used while the product was being built. It is not the manual. |

---

## 22. A short test that proves the rules

Do these once before treating a new deploy as the same product.

1. Sign in as the owner. Team is visible. Sign in as an employee. Team is not.
2. Employee logs wake, a work block, a break inside it, and sleep. Productive shrinks by the break. Buffer is the awake gap. Awake equals productive + personal + buffer when there is no travel or delivery.
3. Two overlapping work blocks. The total is the union, not the sum.
4. A cancelled work block with a start and an end still sits inside productive. The cancelled count is still shown. A cancelled block fully inside another work block does not increase the hours.
5. An open task today grows until now. The same open task on yesterday adds zero.
6. Hold, then Resume. Two blocks. The day unions them.
7. A travel block of 4 hours with a 1 hour call inside it. Time travelled stays 4 hours. Productive includes the call.
8. A delivery block is not productive, and it is not travel.
9. Mark a date Off. Totals show 0. The tasks are still in the list. Switch back to Working and the hours return.
10. Assign to two people. Both inboxes show it after refresh. Start on one person. That person’s tracker has the block. The other person’s tracker does not. The other leads see a start card after refresh.
11. Employee requests a department. It does not change until a lead approves.
12. Nobody can change or remove the Owner.
13. On a phone, the weekly table scrolls sideways and the week range stays on one line.
