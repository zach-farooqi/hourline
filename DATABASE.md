# Hourline database (Supabase)

This note describes the **live** Supabase database, not a sketch. It was read from the project on 22 December 2026.

| | |
| --- | --- |
| Supabase project | **Hourline** |
| Project id | `lajxlxvzichdkavmpfca` |
| Region | us-east-1 |
| Postgres | 17 |
| Status | Active and healthy |
| Size of the whole database | **12 MB** |
| Company stored inside it | **Pryd** (one row) |

The browser never connects to this database. Vercel’s server connects with `DATABASE_URL`. Row level security is turned **on** for every table, and the public Supabase key is not allowed to read or write them. That is why the Supabase website can look locked even though the app works.

Schema files `0001` through `0011` have all been applied. Their names are stored in `_migrations`. Each file runs once.

---

## What is in it right now

Four people can sign in. Their Pryd roles:

| Role | People |
| --- | --- |
| Owner | 1 |
| Admin | 1 |
| Employee | 2 |

| Table | Rows | Plain meaning |
| --- | --- | --- |
| `user` | 4 | Login account |
| `account` | 4 | Password hash for that login. Not the real password |
| `session` | 18 | Phones and computers that are still signed in |
| `password_resets` | 1 | One forgot-password link, stored only as a hash |
| `verification` | 0 | Unused Better Auth codes |
| `companies` | 1 | Pryd |
| `members` | 4 | The Pryd card: display name, role, department, Hours on/off |
| `invites` | 0 | Nobody is waiting on an invite email |
| `departments` | 17 | The editable department list |
| `categories` | 10 | Category names and their default type |
| `statuses` | 5 | Pending, In Progress, Completed, On Hold, Cancelled |
| `day_bounds` | 46 | One wake/sleep row per person per date |
| `tasks` | 197 | Every logged block. This is almost all of the real data |
| `assignments` | 10 | 8 finished, 2 still open |
| `notices` | 1 | One inbox card |
| `conversations` | 7 | Old chat shells. The app does not use them |
| `conversation_members` | (with chat) | Old. Unused |
| `messages` | 1 | One leftover chat line. Unused |
| `_migrations` | 11 | Bookkeeping. Not product data |

Member flags today:

| Flag | Count |
| --- | --- |
| Profile photos stored | 0 |
| Hours on | 3 |
| Hours off | 1 |
| Waiting for a department change | 0 |
| Waiting for Admin access | 0 |

The 12 MB is the whole Postgres database, including its own system files. A task is a few hundred bytes of text. 197 tasks are a small slice of that 12 MB.

---

## How the rows connect

```
"user".id
    = members.user_id
         = tasks.person_id
         = day_bounds.person_id
         = assignments.person_id
         = notices.person_id
```

`user` is only the login. The name on the team list is `members.name`. It is not the email address.

`tasks.category_id` matches `categories.id`. `tasks.status_id` matches `statuses.id`. `tasks.assignment_id` matches `assignments.id` when the block was started from Inbox. Those links are kept by the server. Postgres does not draw a foreign-key arrow for them.

Deleting the company row would delete members, invites, categories, and statuses (`on delete cascade`). Tasks and day rows would **not** disappear automatically, because they have no foreign key. The Remove button in the app deletes a person’s rows itself.

---

## Login tables

Column names here are camelCase because Better Auth requires it.

### `user`

| Column | Meaning |
| --- | --- |
| `id` | Primary key. Same value as `members.user_id` |
| `name` | Name captured at sign-up. Not the Pryd display name |
| `email` | Unique login email |
| `emailVerified` | Whether the address was verified |
| `image` | Unused |
| `createdAt`, `updatedAt` | Timestamps |

### `session`

One row per device that is still logged in. Phone and desktop are two rows. An idle session does not create tasks and does not call Vercel until that device opens the app.

| Column | Meaning |
| --- | --- |
| `id` | Primary key |
| `token` | Unique session cookie value |
| `expiresAt` | When this login dies |
| `userId` | Which `user` |
| `ipAddress`, `userAgent` | Where they signed in from |
| `createdAt`, `updatedAt` | Timestamps |

Deleting a user deletes their sessions.

### `account`

| Column | Meaning |
| --- | --- |
| `providerId` | `credential` for email + password |
| `password` | The hash. Never the typed password |
| `userId` | Which `user` |
| `accessToken`, `refreshToken`, `idToken`, expiry columns, `scope` | Present for Google-style login. Empty in this version |

### `password_resets`

Hourline’s own forgot-password table, separate from Better Auth.

| Column | Meaning |
| --- | --- |
| `user_id` | Who asked |
| `token_hash` | Hash of the link. Unique |
| `expires_at` | When the link dies |
| `used` | True after they set a new password |

The email contains the raw token. The database does not.

### `verification`

Short-lived Better Auth codes. Empty right now.

---

## Company tables

### `companies`

| Column | Meaning |
| --- | --- |
| `id` | Primary key |
| `name` | `Pryd` |
| `owner_email` | The owner address stored with the company |
| `created_at` | When Pryd was created |

### `members`

One row per person. `user_id` is the primary key, so one login belongs to one company.

| Column | Meaning |
| --- | --- |
| `user_id` | Same as `user.id` |
| `company_id` | Pryd |
| `email` | Unique, ignoring capital letters |
| `name` | Display name on the team list and profile |
| `role` | Only `owner`, `admin`, or `employee` |
| `department` | Current department. Default `Operations` |
| `dept_requested` | A department the employee asked for. Empty after a lead approves or if there is no request |
| `initials` | Letters in the circle |
| `tone` | Color of that circle. Default `#4e8d88` |
| `photo_url` | Column still exists. Every row is empty. Photos are not saved |
| `admin_requested` | True while an employee is asking to become Admin |
| `count_in_team` | Hours on/off for the **team totals only**. Their own tracker is unchanged. Default on |
| `created_at` | When they joined |

### `invites`

A person who was emailed but has not become a member yet. Empty right now.

| Column | Meaning |
| --- | --- |
| `email`, `name`, `department` | What the lead typed |
| `invited_by` | Who sent it |
| `company_id` | Pryd |
| `created_at` | When |

### `departments`

The 17 names in the database: Accounting, Business Development, CEO, Content, Customer Success, Design, Engineering, Finance, HR, Leadership, Legal, Manager, Marketing, Operations, Product, Sales, Warehouse.

| Column | Meaning |
| --- | --- |
| `id` | Primary key |
| `company_id` | Pryd |
| `name` | The label. The same company cannot have two departments with the same name, ignoring case |

### `categories`

The default type when someone picks that category. The task can still override it.

| Name in the database | Default kind |
| --- | --- |
| Operations | work |
| Admin | work |
| Marketing | work |
| Content Creation | work |
| Web App | work |
| Web Designing | work |
| Personal | personal |
| Break | break |
| Travel | travel |
| Delivery | delivery |

| Column | Meaning |
| --- | --- |
| `id` | Primary key |
| `company_id` | Pryd |
| `name` | What the menu shows |
| `kind` | `work`, `personal`, `break`, `travel`, or `delivery` |
| `builtin` | True for the originals that shipped with the app |

### `statuses`

Cancelled, Completed, In Progress, On Hold, Pending. Columns: `id`, `company_id`, `name`, `builtin`.

---

## The day

Hours are **not** stored. Wake, sleep, and each block are stored. Productive, personal, travelled, delivery, and buffer are calculated when the page opens.

### `day_bounds`

One row per person per date. Primary key is `(person_id, date)`.

| Column | Meaning |
| --- | --- |
| `person_id` | Who |
| `date` | Text `YYYY-MM-DD` |
| `wake` | Text `HH:MM`, or empty |
| `sleep` | Text `HH:MM`, or empty |
| `day_status` | `working`, `half`, `off`, or `vacation`. Default `working` |
| `edited_by` | The lead who last changed this row. Empty if the person changed their own day |

Of the 46 day rows: **41 Working, 4 Half day, 1 Off.** No vacation row is stored yet.

**Not started** is not a value in this column. The app shows “Not started” when `wake` is empty and `day_status` is still `working`.

Off and vacation make the **shown** hours 0. The task rows for that date are not deleted.

### `tasks`

197 rows. One logged block.

| Column | Meaning |
| --- | --- |
| `id` | Primary key |
| `person_id` | Who |
| `date` | The wake date, including an overnight block that ends after midnight |
| `name` | The title |
| `category_id` | Which category |
| `status_id` | Pending, In Progress, Completed, On Hold, or Cancelled |
| `start_hm` | `HH:MM`, or empty |
| `end_hm` | `HH:MM`, or empty if the task is still open |
| `notes` | Text. Default empty |
| `assignment_id` | Set when this row was started from an Inbox assignment |
| `kind` | The type **on this task only**: work, personal, break, travel, delivery. Changing it does not rewrite the category or any other task |
| `edited_by` | Lead who last edited it. Empty if the owner of the task edited it |

Kind stored today:

| Kind | Tasks |
| --- | --- |
| work | 99 |
| empty | 73 |
| break | 9 |
| travel | 8 |
| personal | 7 |
| delivery | 1 |

An empty `kind` is an older row. The app uses that category’s kind instead. Operations still counts as work. Travel still counts as travel.

There is an index on `(person_id, date)` because every screen loads one person’s day that way.

---

## Assignments and inbox

### `assignments`

| Column | Meaning |
| --- | --- |
| `id` | Primary key |
| `company_id` | Pryd |
| `person_id` | Who it was assigned to |
| `title` | The task name |
| `department` | Optional department label |
| `notes` | Optional |
| `due` | Optional date text |
| `state` | `open`, then `started`, then `done` |
| `group_id` | Same value on every person when one assign went to several people |
| `target_label` | The “who” text shown to the lead |

Today: **8 done, 2 open.** Inbox hides done items so the list does not grow on screen. The done rows can still sit in this table.

### `notices`

| Column | Meaning |
| --- | --- |
| `person_id` | Who sees the card |
| `title`, `body` | The text |
| `at` | When |
| `read` | Whether they have opened Inbox |
| `kind` | What kind of card. Default `info` |
| `related_person_id` | Whose tracker to open |

Only **1** notice is stored. Start/end cards and decided access requests are removed so this table does not become a forever log.

---

## Tables that exist and are not used

`conversations`, `conversation_members`, and `messages` were created for chat. Chat is off. There are 7 conversation rows and 1 message left from earlier. The current app does not read or write them. They are not part of the hour math.

`photo_url` on `members` is the same kind of leftover. The column is there. Every value is empty.

---

## What grows, and what does not

| Grows when people work | Does not grow in this version |
| --- | --- |
| `tasks` — one row per logged block | Photos |
| `day_bounds` — one row per person per day they touch | Chat messages (feature is off) |
| `session` — one row per device, not per task | A running log of every click |
| `assignments` — one row per assigned person | Hours. Those are calculated, not saved |

Ten people logging about 50 tasks a day is on the order of 15,000 task rows a month. That is still small next to a 12 MB database that already holds 197 tasks.

What costs money on Vercel is how often the server runs, not these row sizes. Opening the app is one read. Each save is one write. An idle signed-in phone does not keep writing.
