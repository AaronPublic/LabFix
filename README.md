# LabFix: Computer Laboratory Issue Reporting System

LabFix lets students and faculty report broken computers in the university computer labs. They take a photo, pick the lab and PC number, describe the problem, and submit. IT Support staff see every report on a dashboard and update each report's status (**Pending → In Progress → Resolved**). An Admin can do everything IT Support can, and also manages accounts, edits the report form, and reads the audit log.

> **Ready for AWS.** With no AWS settings, the app runs on **in-memory mock data** (resets on restart) and photos are checked but not saved. Set `DB_HOST` in `.env.local` and it uses **RDS MySQL**; set `S3_BUCKET` and photos go to **Amazon S3**. No code changes needed. See [DEPLOYMENT.md](DEPLOYMENT.md).

Built with **Next.js 16 (App Router, JavaScript)** and **Tailwind CSS 4**. The only dependencies are `next`, `react`, `react-dom`, and Tailwind.

---

## Run locally

Requirements: **Node.js 20.9 or newer** (`node -v`).

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env.local        # Windows PowerShell: Copy-Item .env.example .env.local

# 3. Generate a session secret and paste it after SESSION_SECRET= in .env.local
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 4. Start the development server
npm run dev
```

Open http://localhost:3000.

To test the production build locally:

```bash
npm run build
npm start
```

## Demo login accounts

| Role | Email | Password |
|---|---|---|
| Reporter (student / faculty) | `reporter@labfix.edu` | `Reporter123!` |
| IT Support | `itsupport@labfix.edu` | `Support123!` |
| Admin | `admin@labfix.edu` | `Admin123!` |

The login page shows these accounts only when `NODE_ENV` is not `"production"`, so they are hidden after `npm run build` + `npm start`. They still work there.

## Pages

| URL | Who | What it does |
|---|---|---|
| `/` | logged in | Home (where login lands). Reporter: open reports + lab status board. IT Support: counts, oldest pending reports, reports in progress, lab status board. Admin: the same plus a users tile, with the newest audit log entries instead of "in progress". Logged-out visitors go to `/login` |
| `/login` | everyone | Email + password login |
| `/register` | everyone | Create a Reporter account (name, university email, password) after a confirm step, then go to `/login` to log in |
| `/report` | Reporter | Form to report an issue (lab, PC number, issue type, description, photo) |
| `/my-reports` | Reporter | Your own reports and their status |
| `/dashboard` | IT Support, Admin | Counts, status tabs, lab filter, and a reports table, 5 per page (`?lab=lab-1&status=Pending&page=2`) |
| `/dashboard/reports/LF-0001` | IT Support, Admin | Report details, answers to extra fields, photo, status update form, and activity timeline |
| `/admin/users` | Admin | Search and filter accounts; create an account with any role; change a role; deactivate / reactivate; reset a password |
| `/admin/report-form` | Admin | Edit the Report an Issue form: field text, photo required or not, issue types, extra fields (short text, long text, dropdown, yes/no), and the labs. Has a live preview |
| `/admin/audit` | Admin | The audit log: report updates, logins (and failed logins), and every admin change. Filter by event, person and dates |

### Roles

- **Reporter** (students, faculty): submits reports and follows them on My Reports.
- **IT Support**: sees every report and updates its status. Does **not** see the audit log.
- **Admin**: everything IT Support can do, plus users, the report form and the audit log.
  - An Admin can't change their own role or deactivate themselves, and the last active Admin can't be demoted or deactivated, so there is always an Admin.
  - Nothing is deleted (the app's database account has no `DELETE` permission): accounts are **deactivated**, and labs, issue types and extra fields are **hidden**. Old reports keep what they were sent with.

## Folder and file guide

```
LabFix/
├── app/                          Pages and API routes (Next.js App Router)
│   ├── layout.js                 Root HTML layout
│   ├── globals.css               Theme: school colors, glass surfaces (glass / glass-dark), login animation, reduced motion
│   ├── not-found.js              404 page
│   ├── login/page.js             Login page (shows demo accounts in development)
│   ├── register/page.js          Create account (Reporters only)
│   ├── (app)/                    Logged-in pages (the "(app)" group does not appear in URLs)
│   │   ├── layout.js             Checks the session and shows the Navbar
│   │   ├── error.js              Friendly error screen
│   │   ├── page.js               Home "/" (different view for Reporter, IT Support and Admin)
│   │   ├── report/page.js        Report an Issue (Reporter)
│   │   ├── my-reports/page.js    My Reports (Reporter)
│   │   ├── dashboard/
│   │   │   ├── layout.js         Staff-only check (IT Support + Admin) for all dashboard pages
│   │   │   ├── page.js           Dashboard
│   │   │   ├── loading.js        Loading skeleton
│   │   │   └── reports/[id]/page.js  Report details
│   │   └── admin/                Admin only (layout.js checks the role)
│   │       ├── users/page.js     Accounts: create, change role, deactivate, reset password
│   │       ├── report-form/page.js  Edit the Report an Issue form and the labs
│   │       └── audit/page.js     The audit log
│   └── api/                      API (Route Handlers)
│       ├── auth/login/route.js   POST: log in (rate limited, audited)
│       ├── auth/register/route.js POST: create a Reporter account (rate limited, honeypot)
│       ├── auth/logout/route.js  POST: log out
│       ├── reports/route.js      POST: create report (multipart, photo + custom fields)
│       ├── reports/[id]/route.js PATCH: update status + remarks (IT Support + Admin)
│       └── admin/                Admin only: users, users/[id], report-form, labs, labs/[id]
├── components/                   Reusable UI pieces
│   ├── Navbar.js                 Logo, role-based links, user name, Log out
│   ├── StatusBadge.js            Pending (red), In Progress (yellow), Resolved (blue)
│   ├── LabStatusBoard.js         Home: open PCs per lab, as status-colored chips
│   ├── LiveTicket.js             Login art: a ticket that moves Pending → In Progress → Resolved
│   ├── Paginated.js              Shows a list a few items at a time (Previous / Next)
│   ├── PagerControls.js          "1–5 of 12" + arrows (buttons or ?page= links)
│   ├── Footer.js                 Glass footer
│   ├── IssueIcon.js              Icon tile per issue type (monitor, power, wifi, keyboard...)
│   ├── ActivityList.js           Home (Admin): newest audit log entries
│   ├── Modal.js, RoleBadge.js    Pop-up dialog (native <dialog>), role pill
│   ├── admin/UserAdmin.js        Users table + New account / role / password / deactivate dialogs
│   ├── admin/ReportFormEditor.js Report form editor with live preview, and the labs editor
│   ├── HomeSection.js            Home: titled card used for each block
│   ├── ReportButton.js           Yellow "Report an Issue" button
│   ├── RelativeTime.js           "3 days ago" with the exact time on hover
│   ├── StatusProgress.js         3-step Pending → In Progress → Resolved bar
│   ├── SchoolStripe.js           Blue / yellow / red brand band
│   ├── ReportForm.js             Report form with chips, counter, photo preview
│   ├── LoginForm.js              Login form
│   ├── StatusUpdateForm.js       IT Support status form
│   ├── StatGrid.js, Filters.js, ReportsTable.js   Bold count tiles, status tabs + lab filter, reports list
│   ├── Timeline.js, PhotoPlaceholder.js               Report details parts
│   └── Alert.js, EmptyState.js, PageHeader.js, SubmitButton.js, Spinner.js, Logo.js
├── lib/                          Server logic (no UI)
│   ├── data.js                   Picks the data source: MySQL if DB_HOST is set, else mock
│   ├── data-mysql.js             Data functions on RDS MySQL (prepared statements)
│   ├── data-mock.js              Same functions on in-memory mock data
│   ├── storage.js                Photos on S3 if S3_BUCKET is set (pre-signed URLs), else placeholder
│   ├── session.js                Signed session cookie + role checks (re-checks the user in the DB)
│   ├── report-form.js            Report form settings: defaults, checks, custom-field answers
│   ├── admin-api.js              Shared start of every /api/admin route (Admin + same-origin + JSON)
│   ├── validation.js             Server-side input + photo validation
│   ├── password.js               scrypt password hashing
│   ├── rate-limit.js             Login and sign-up rate limits (in-memory Map)
│   ├── password-rules.js         Password rules + strength meter (used by the form AND the server)
│   ├── common-passwords.js       Passwords too common to allow
│   ├── request.js                Same-origin check for POST/PATCH (CSRF protection)
│   ├── constants.js              Roles, statuses, issue types, limits
│   ├── status-styles.js          Color of each status (badge, dot, card edge)
│   ├── ui.js                     Shared button / input / card classes (one look everywhere)
│   └── format.js                 Date formatting ("Nov 19, 2026", "3 days ago")
├── db/schema.sql, db/app-user.sql   MySQL tables + labs, and the limited app account
├── db/migrations/002-admin.sql   Upgrades an older database (Admin role, audit log, form settings)
├── scripts/create-user.mjs       Creates login accounts (hashed passwords) in MySQL; needed for the first Admin
├── deploy/                       Nginx config and IAM policy for AWS
├── next.config.mjs               Security headers, poweredByHeader: false
├── .env.example                  Example environment variables (copy to .env.local)
├── DEPLOYMENT.md                 Step-by-step AWS Free Tier deployment guide
└── README.md
```

## Security features

1. **Passwords** are hashed with Node's `crypto.scrypt` and a random salt, then compared with `timingSafeEqual`. No plain-text passwords are stored.
2. **Session** is a cookie signed with HMAC-SHA256 (`SESSION_SECRET`) that holds only `id`, `name`, `role`, when it was made, and the expiry time. It is `httpOnly`, `sameSite: "lax"`, `path: "/"`, and expires after 8 hours. `secure` is controlled by `COOKIE_SECURE`. On **every request** the user is loaded from the database, so a deactivation or role change works on their next click, and a password reset logs them out everywhere.
3. **Role checks on the server** for every protected page and API route. APIs return `401` when you are not logged in and `403` when your role is wrong.
4. **Server-side validation**: the lab must exist and be shown, the PC number must match `/^[A-Za-z0-9-]{1,10}$/`, the issue type must be one the Admin has on the form, the description must be 10–500 characters, and every extra field is checked by its type (required, length, dropdown option).
5. **Photo checks**: maximum 5 MB, MIME type must be JPEG/PNG/WEBP, **magic bytes** must match a real image, and the file gets a random `crypto.randomUUID()` name.
6. **Login rate limit**: 5 attempts per 15 minutes per IP + email.
7. **Generic login errors**: "Invalid email or password".
8. **Security headers**: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and no `X-Powered-By`.
9. **No secrets in code**: secrets live in `.env.local`, which `.gitignore` ignores.
10. **No `dangerouslySetInnerHTML`**. React escapes all text.
11. **Same-origin check** on POST/PATCH API requests (extra CSRF protection).
12. **Sign-up** (see below): Reporter role only, university email domains only, NIST-style password rules, 5 sign-ups per hour per IP, and a honeypot field against bots.
13. **Audit log** (Admin only): every report submission and status change, every login and failed login (email + IP, never the password), and every admin change is recorded with who did it and when.

## Sign-up rules

- **Who can sign up:** anyone whose email ends in a domain listed in `ALLOWED_EMAIL_DOMAINS` (e.g. `ua.edu.ph`, which also allows `student.ua.edu.ph`). Leave it empty only on your laptop: empty means any email is accepted. **Set it in production.**
- **Role:** every new account is a **Reporter**. The server never reads a role from the form. IT Support and Admin accounts are made by an Admin on `/admin/users` (the first Admin with `scripts/create-user.mjs`).
- **Password:** 8 to 128 characters, not a common password, and not containing your name or email name (NIST 800-63B: length and a block list, no forced symbol rules). The form shows a strength bar and checklist; the server checks the same rules in `lib/password-rules.js`.
- **Unique:** one account per email (enforced by a `UNIQUE` key in MySQL).
- **No email verification yet.** Because of that, sign-up has to say when an email is already registered, which lets someone check whether an email has an account. The sign-up rate limit keeps this slow. Adding a verification code (for example with Amazon SES) would close this gap.

> Note: the mock data and the rate limit live in memory, so they only work correctly with **one** server process. That is fine for one EC2 instance running one PM2 process.

---

## Next steps

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full step-by-step AWS Free Tier guide. Summary:

1. **RDS MySQL:** run `db/schema.sql` and `db/app-user.sql` (an existing database: run `db/migrations/002-admin.sql` instead of `schema.sql`), set the `DB_*` values in `.env.local`, and create the first Admin with `node --env-file=.env.local scripts/create-user.mjs --role admin ...`. The data code is already in `lib/data-mysql.js`.
2. **Amazon S3:** create a private bucket, attach an IAM Role with `deploy/iam-s3-policy.json` to the EC2 instance, and set `AWS_REGION` and `S3_BUCKET`. No access keys anywhere.
3. **Deploy to EC2 with PM2 + Nginx.**
   - Run `npm ci && npm run build`, then `pm2 start npm --name labfix -- start`.
   - Nginx proxies port 80 to `127.0.0.1:3000` (ready-made config: `deploy/nginx-labfix.conf`).
   - A t3.micro has only 1 GB RAM, so **add a swap file** before running `npm run build` (or build on your computer and copy the `.next` folder).
   - Keep `COOKIE_SECURE=false` while using plain HTTP. Change it to `true` once HTTPS is set up.
