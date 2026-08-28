# How to test Hourline

**Site:** https://hourline-phi.vercel.app  
**Company:** Pryd

**Rule that applies everywhere:** nothing is live. After the **other** person acts, **refresh** (Ctrl+Shift+R) or close and reopen the tab.

Wait until Vercel **Deployments → top row = Ready** before a serious pass.

Use **two browsers** (or one normal + one incognito):

| Window | Who | Role |
| --- | --- | --- |
| A | Owner (you) | CEO |
| B | User-1 | Admin or Employee |

Tick as you go. If a step fails, write the screen + what you clicked.

---

## 0. What this version does not have

Skip these; they are not bugs:

- No Chat
- No profile photo (initials only)
- No Login with Google / X
- No live Inbox number (refresh first)
- No email for “task started” (email is **invite + forgot password** only)

---

## 1. Sign-in / password

**Window A — login**

1. Open the site → email + password.
2. Eye / show password works.
3. Wrong password → error, not a blank page.
4. Forgot password → success screen → Gmail → link goes to **hourline-phi.vercel.app** (not example.com) → set new password with show-password → can log in.
5. After login you see **Pryd** above **Hourline**, **Dashboard**.

**Window B** — same with User-1.

**Pass:** both land inside the app.  
**Fail:** “Loading Hourline…” more than ~10s, or waitlist if they were never invited.

---

## 2. Tabs you should see

| Role | Dashboard | Daily tracker | Team | Inbox | Profile (avatar) |
| --- | --- | --- | --- | --- | --- |
| Owner / Admin | Yes | Yes | Yes | Yes | Yes |
| Employee | Yes | Yes | **No** | Yes | Yes |

Phone: same items on the **bottom bar**.

---

## 3. Daily tracker (every person has this)

Do this as **User-1** first, then once as **Owner**.

### 3.1 Wake / sleep

1. **Wake · Day started → Now**. Awake starts counting.
2. Leave **Sleep** empty. Awake ≈ wake → now. Banner about sleep missing is OK.
3. **Sleep → Now**. Leftover **In Progress** tasks get **End = sleep** and **Completed**.
4. **Clear** sleep. Those tasks stay completed (they do **not** reopen).

### 3.2 Log a task

1. **+ Log task**.
2. Name, **Category** (type work / personal / break shows; you can change it).
3. Start, End or **Now** (Now on End should set **Completed**).
4. Status, notes. Save.
5. Row appears on the list; day map paints teal / gold / gray.
6. **Balance:** awake = productive + personal + buffer.

### 3.3 Hour math (must match)

Same calendar day, in this order:

| Task | Time | Kind |
| --- | --- | --- |
| Work A | 10:00–14:00 | work |
| Nested work | 12:30–13:00 | work |
| Work B | 13:00–15:00 | work |
| Lunch | 13:00–13:30 | personal/break |

**Pass:** overlapping work is **unioned** (not added twice). Lunch is **cut out** of productive. Empty gaps in wake→sleep are **buffer**. You never pick Buffer as a category.

### 3.4 Special cases

- **Cancelled** with start+end: hours still count; status is only a label.
- **Cancelled fully inside** another work block: **+0** extra productive.
- Open task (start, empty end) **today:** counts until now.
- Open task on a **past** day with no end: **0** until an end exists.
- End earlier than start (21:00 → 01:00): overnight on the **wake date**.
- **Hold** then **Resume** = two intervals; productive unions them minus breaks.

### 3.5 Hover on the bar (Dashboard / Team)

Hover **gray** → buffer hours for that day. Hover **teal** → productive only. Hover **gold** → personal. Not the date as the “hours” figure.

---

## 4. Personal Dashboard

1. Month title, four cards: Productive, Personal, Buffer, Awake.
2. Daily split bars; click a day → Daily tracker for that date.
3. Weekly table; pick a week → daily chips.
4. Download (top) → **this page** PDF / CSV.
5. Month/year dropdowns only change **this person’s** ledger.

**Pass:** numbers match the tracker for the same days. Empty days can be 0m.

---

## 5. Profile

1. Avatar = **initials**, no photo upload.
2. Change **display name** → Save → initials update in the header.
3. **Employee:** change department → Save → request, old department until approved.
4. **Owner/Admin:** department changes immediately; they can add/rename/delete departments in the list.
5. **Employee:** **Request Admin access**.
6. Sign out → back to login.

---

## 6. Team (Owner/Admin only)

Last section **By person**:

| Control | Pass |
| --- | --- |
| Tap **name** | That person’s **Dashboard** (full ledger, not tracker-only). Banner: viewing X. **← Back to team**. Daily tracker also works for them. |
| **Employee / Admin** dropdown | Changes access. **Owner · locked** — cannot change, cannot Remove. |
| **Hours on / Hours off** | Off: their buffer **drops out** of month/week/day/department totals. They stay in the list (dimmed). Their own Dashboard still has their hours. |
| **Remove** | Confirm → they disappear. They get waitlist until you invite that email again. **Do not Remove Owner.** |

Also:

1. **Add people** → email, name, department → invite email from Gmail.
2. Pending invite shows; **Cancel** works.
3. **Assign** from Team.
4. Month / week / day breakdown.
5. Download team PDF / CSV (only people with **Hours on**).

---

## 7. Assign + Inbox (two windows — this is the company demo)

### 7.1 CEO assigns to User-1

**Window A (CEO)**

1. Inbox or Team → **Assign**.
2. **People** → check **one or more** names. Also try **Department** and **Everyone**.
3. Title e.g. `manager-demo-1`, notes, due. Submit.

**Window B (User-1)** — **refresh**

4. **Inbox** number ≥ 1 (open work).
5. **Assigned to you** → `manager-demo-1` → **Start**.
6. Daily tracker has a row, **Start = now**, In Progress.

**Window A** — **refresh**

7. Inbox **number** ≥ 1.
8. **Activity:** “User-1 started manager-demo-1”. Tap → their tracker.
9. **Team assignments** shows `started` (done jobs stay off this list).

### 7.2 User-1 ends

**Window B:** tracker **End / Now** (Completed) **or** Inbox **Mark done**.

**Window A — refresh**

10. Activity: “completed…”. Number was there **before** you opened Inbox.
11. After you **open Inbox**, next full reload **clears** that activity (so it does not pile up).

### 7.3 Admin who is also an employee

If User-1 is Admin they still get **Assigned to you** with **Start** (not only the CEO list).

---

## 8. Access requests

**Need a true Employee** (or demote someone on Team, then they log in).

1. Employee Profile → **Request Admin access**.
2. CEO refresh → Inbox number + Activity with **Approve / Decline**.
3. Approve → Employee refresh → they have Team + Assign. Role on Profile = Admin.
4. That “You’re an Admin” card: they **see** it, next visit it **deletes**.
5. CEO cannot be demoted. Admin can set others to Employee/Admin.

Department request: same path, Approve/Decline on Inbox.

---

## 9. Invite + join (new person)

1. CEO **Add people** with a real mailbox you can open.
2. Email arrives (check spam).
3. Link → set password → they join as **Employee**.
4. Until they join they are **not** in hour totals.
5. After join: their own Dashboard starts at 0; CEO sees them on Team.

---

## 10. Privacy

Log in as **Employee** (not Admin):

- No **Team** tab.
- Cannot open another person’s tracker.
- Inbox = only **their** assignments.
- Hours of others stay hidden.

---

## 11. Two devices, same person

1. Phone + desktop, same login.
2. Add a task on phone → **refresh** desktop → it appears.
3. Leave both in background 10 minutes → Vercel usage should **not** jump.
4. Do **not** save the **same** task in the same second on both (last save wins).

---

## 12. Download / print

On **Dashboard**, **Daily tracker**, and **Team**:

1. Download icon → PDF (print dialog / HTML) and CSV.
2. File matches **that page** (person vs team, that month).

---

## 13. CEO buffer vs team totals

1. Owner Daily tracker: set a long wake with few tasks → personal Dashboard buffer is **large**. That is correct.
2. Team → Owner row → **Hours off**.
3. Team month buffer **falls**. Employees with **Hours on** still count.

Talking point: Owner idle time does not have to pollute team KPI.

---

## 14. Suggested order for a manager demo (15–20 min)

1. Two windows: you = CEO, colleague = User-1.
2. User-1 logs wake + one work task. Balance holds.
3. CEO Assign `demo` → User-1 refresh → Start → appears on tracker.
4. CEO refresh → Inbox number + Activity. Tap through to their tracker.
5. User-1 End → CEO refresh → completed.
6. Team: **Hours off** on CEO → totals change.
7. Say: live board is v2 and costs money; this v1 is refresh.

---

## 15. If something looks “broken”

| Symptom | First check |
| --- | --- |
| Inbox empty after assign | Other person **refresh**; deploy **Ready** |
| No Inbox number | Refresh; open assignments or Start/End from the **other** account |
| Dashboard 0m | You are on **this person’s** month; wake set; not looking at a drilled teammate |
| “Loading Hourline…” | Wait 8s → Go to sign in; don’t spam refresh |
| Invite not in mail | Spam; Gmail SMTP; they must use the invited address |
| Team missing | That login is **Employee** |
