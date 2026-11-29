"use client";
// The Admin's user table and its dialogs:
//   New account · Change role · Reset password · Deactivate / Reactivate
// Each action calls /api/admin/users and then refreshes the page data.
// The server checks everything again (role, password rules, "last Admin").
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABELS, ROLE_LIST, ROLES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { checkPassword } from "@/lib/password-rules";
import { buttonClass, cardClass, inputClass, labelClass } from "@/lib/ui";
import Alert from "../Alert";
import EmptyState from "../EmptyState";
import Modal from "../Modal";
import RoleBadge from "../RoleBadge";
import Spinner from "../Spinner";

const ROLE_HELP = {
  [ROLES.REPORTER]: "Submits reports and follows their status.",
  [ROLES.IT_SUPPORT]: "Sees every report and updates its status.",
  [ROLES.ADMIN]: "Everything IT Support can do, plus users, the report form and the audit log.",
};

// Sends JSON and returns { ok, data }. Never throws.
async function send(url, method, body) {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "Cannot reach the server. Check your connection and try again." } };
  }
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-crimson-700">
      {message}
    </p>
  );
}

function DialogButtons({ busy, onCancel, submitLabel, busyLabel, danger = false }) {
  return (
    <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <button type="button" onClick={onCancel} disabled={busy} className={buttonClass("secondary", "w-full sm:w-auto")}>
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className={danger ? `${buttonClass("primary", "w-full sm:w-auto")} !bg-crimson-700 hover:!bg-crimson-800` : buttonClass("primary", "w-full sm:w-auto")}
      >
        {busy && <Spinner />}
        {busy ? busyLabel : submitLabel}
      </button>
    </div>
  );
}

// Password box with Show/Hide and the same live checklist as sign-up.
function PasswordInput({ id, value, onChange, details, error }) {
  const [show, setShow] = useState(false);
  const rules = checkPassword(value, details);
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Password
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete="new-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-rules${error ? ` ${id}-error` : ""}`}
          className={`${inputClass(error)} pr-16`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-pressed={show}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute inset-y-1 right-1 rounded-md px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <ul id={`${id}-rules`} className="mt-2 space-y-1">
        {rules.map((rule) => (
          <li key={rule.id} className={`flex items-center gap-2 text-xs ${rule.ok ? "text-brand-700" : "text-slate-500"}`}>
            <span aria-hidden="true">{rule.ok ? "✓" : "•"}</span>
            {rule.label.replace("your name", "the person's name")}
            <span className="sr-only">{rule.ok ? "(done)" : "(not yet)"}</span>
          </li>
        ))}
      </ul>
      <FieldError id={`${id}-error`} message={error} />
      <p className="mt-2 text-xs text-slate-500">Share it with the person privately. They can't change it themselves yet, so pick one they can remember.</p>
    </div>
  );
}

function RolePicker({ value, onChange, name }) {
  return (
    <fieldset>
      <legend className={labelClass}>Role</legend>
      <div className="space-y-2">
        {ROLE_LIST.map((role) => (
          <label
            key={role}
            className={`flex cursor-pointer gap-3 rounded-lg border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600 ${
              value === role ? "border-brand-600 bg-brand-50/70 ring-2 ring-brand-600/15" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <input type="radio" name={name} value={role} checked={value === role} onChange={() => onChange(role)} className="mt-0.5 accent-brand-700" />
            <span>
              <span className="block text-sm font-semibold text-slate-900">{ROLE_LABELS[role]}</span>
              <span className="block text-xs text-slate-500">{ROLE_HELP[role]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// ---------- New account ----------

export function NewUserButton() {
  const router = useRouter();
  const empty = { name: "", email: "", role: ROLES.REPORTER, password: "" };
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setValues((v) => ({ ...v, [key]: value }));

  function close() {
    setOpen(false);
    setValues(empty);
    setErrors({});
    setFormError("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    const { ok, data } = await send("/api/admin/users", "POST", values);
    setBusy(false);
    if (!ok) {
      setErrors(data.fields || {});
      setFormError(data.error || "Could not create the account.");
      return;
    }
    close();
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("accent")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        New account
      </button>
      <Modal open={open} onClose={close} busy={busy} title="New account" description="The person can log in right away with this email and password." size="lg">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Alert type="error">{formError}</Alert>
          <div>
            <label htmlFor="new-name" className={labelClass}>
              Full name
            </label>
            <input id="new-name" value={values.name} onChange={(e) => set("name")(e.target.value)} autoComplete="off" aria-invalid={Boolean(errors.name)} className={inputClass(errors.name)} />
            <FieldError message={errors.name} />
          </div>
          <div>
            <label htmlFor="new-email" className={labelClass}>
              Email
            </label>
            <input
              id="new-email"
              type="email"
              value={values.email}
              onChange={(e) => set("email")(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errors.email)}
              className={inputClass(errors.email)}
            />
            <FieldError message={errors.email} />
          </div>
          <RolePicker name="new-role" value={values.role} onChange={set("role")} />
          <FieldError message={errors.role} />
          <PasswordInput id="new-password" value={values.password} onChange={set("password")} details={values} error={errors.password} />
          <DialogButtons busy={busy} onCancel={close} submitLabel="Create account" busyLabel="Creating..." />
        </form>
      </Modal>
    </>
  );
}

// ---------- Table + row actions ----------

export default function UserAdmin({ users, meId, emptyTitle, footer }) {
  const router = useRouter();
  // action = { type: "role" | "password" | "active", user }
  const [action, setAction] = useState(null);
  const [role, setRole] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  function open(type, user) {
    setAction({ type, user });
    setRole(user.role);
    setPassword("");
    setError("");
  }
  const close = () => setAction(null);

  async function submit(event) {
    event.preventDefault();
    const { type, user } = action;
    const body = type === "role" ? { role } : type === "password" ? { password } : { active: !user.active };
    if (type === "role" && role === user.role) return close();

    setBusy(true);
    setError("");
    const { ok, data } = await send(`/api/admin/users/${encodeURIComponent(user.id)}`, "PATCH", body);
    setBusy(false);
    if (!ok) {
      setError(data.fields?.password || data.fields?.role || data.error || "Could not save the change.");
      return;
    }
    setNotice(
      type === "role"
        ? `${user.name} is now ${ROLE_LABELS[role]}.`
        : type === "password"
          ? `Password reset for ${user.name}. They have been logged out everywhere.`
          : user.active
            ? `${user.name} has been deactivated and logged out.`
            : `${user.name} can log in again.`
    );
    close();
    router.refresh();
  }

  if (users.length === 0) {
    return <EmptyState title={emptyTitle} message="Try another search or filter." />;
  }

  const user = action?.user;

  return (
    <>
      {notice && (
        <div className="mb-3">
          <Alert type="success">{notice}</Alert>
        </div>
      )}

      <div className={`overflow-hidden ${cardClass}`}>
        <ul className="divide-y divide-slate-900/[0.06]">
          {users.map((u) => {
            const isMe = u.id === meId;
            return (
              <li key={u.id} className={`flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:gap-6 ${u.active ? "" : "bg-slate-50/60"}`}>
                <div className="min-w-0 flex-1">
                  <p className={`flex flex-wrap items-center gap-2 font-semibold ${u.active ? "text-slate-900" : "text-slate-500"}`}>
                    {u.name}
                    {isMe && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-brand-100">You</span>}
                  </p>
                  <p className="truncate text-sm text-slate-500">{u.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm lg:w-64">
                  <RoleBadge role={u.role} />
                  {u.active ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-crimson-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-crimson-600" aria-hidden="true" />
                      Deactivated
                    </span>
                  )}
                  <span className="text-xs text-slate-500">· since {formatDate(u.createdAt)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => open("role", u)}
                    disabled={isMe}
                    title={isMe ? "Another Admin has to change your role" : undefined}
                    className={buttonClass("secondary", "!min-h-9 px-3 text-xs")}
                  >
                    Change role
                  </button>
                  <button type="button" onClick={() => open("password", u)} className={buttonClass("secondary", "!min-h-9 px-3 text-xs")}>
                    Reset password
                  </button>
                  <button
                    type="button"
                    onClick={() => open("active", u)}
                    disabled={isMe}
                    title={isMe ? "You can't deactivate your own account" : undefined}
                    className={`${buttonClass("ghost", "!min-h-9 px-3 text-xs")} ${u.active ? "text-crimson-700 hover:bg-crimson-50" : "text-brand-700"}`}
                  >
                    {u.active ? "Deactivate" : "Reactivate"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {footer}
      </div>

      <Modal
        open={action?.type === "role"}
        onClose={close}
        busy={busy}
        title={`Change role: ${user?.name}`}
        description="The new role takes effect on their next click. They don't need to log in again."
      >
        <form onSubmit={submit} noValidate>
          {error && (
            <div className="mb-4">
              <Alert type="error">{error}</Alert>
            </div>
          )}
          <RolePicker name="change-role" value={role} onChange={setRole} />
          <DialogButtons busy={busy} onCancel={close} submitLabel="Save role" busyLabel="Saving..." />
        </form>
      </Modal>

      <Modal
        open={action?.type === "password"}
        onClose={close}
        busy={busy}
        title={`Reset password: ${user?.name}`}
        description="They will be logged out everywhere and must use the new password."
      >
        <form onSubmit={submit} noValidate>
          <PasswordInput id="reset-password" value={password} onChange={setPassword} details={user || {}} error={error} />
          <DialogButtons busy={busy} onCancel={close} submitLabel="Reset password" busyLabel="Saving..." />
        </form>
      </Modal>

      <Modal
        open={action?.type === "active"}
        onClose={close}
        busy={busy}
        title={user?.active ? `Deactivate ${user?.name}?` : `Reactivate ${user?.name}?`}
        description={
          user?.active
            ? "They will be logged out right away and can't log in. Their reports and history are kept. You can reactivate them later."
            : "They will be able to log in again with their current password."
        }
      >
        <form onSubmit={submit} noValidate>
          {error && <Alert type="error">{error}</Alert>}
          <DialogButtons
            busy={busy}
            onCancel={close}
            submitLabel={user?.active ? "Deactivate" : "Reactivate"}
            busyLabel="Saving..."
            danger={user?.active}
          />
        </form>
      </Modal>
    </>
  );
}
