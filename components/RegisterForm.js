"use client";
// Sign-up form. Sends the data to POST /api/auth/register.
// The checks here only help the user; the server checks everything again.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NAME_MAX, NAME_MIN, PASSWORD_MAX, SCHOOL_ID_PATTERN } from "@/lib/constants";
import { checkPassword, passwordError, passwordStrength } from "@/lib/password-rules";
import { inputClass, labelClass } from "@/lib/ui";
import Alert from "./Alert";
import SubmitButton from "./SubmitButton";

const FIELDS = ["name", "schoolId", "email", "password", "confirmPassword"];
const EMPTY = { name: "", schoolId: "", email: "", password: "", confirmPassword: "" };

const STRENGTH = [
  { label: "", bar: "" },
  { label: "Too weak", bar: "bg-crimson-500", text: "text-crimson-700" },
  { label: "Fair", bar: "bg-gold-400", text: "text-gold-800" },
  { label: "Good", bar: "bg-brand-500", text: "text-brand-700" },
  { label: "Strong", bar: "bg-brand-700", text: "text-brand-800" },
];

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-crimson-700">
      {message}
    </p>
  );
}

// The same rules as validateRegistration in lib/validation.js.
function checkField(field, values, domain) {
  const name = values.name.trim().replace(/\s+/g, " ");
  const email = values.email.trim().toLowerCase();
  const schoolId = values.schoolId.trim().toUpperCase();

  switch (field) {
    case "name":
      return name.length < NAME_MIN || name.length > NAME_MAX || !/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(name)
        ? "Enter your full name (letters, spaces, . ' - only)."
        : "";
    case "schoolId":
      return SCHOOL_ID_PATTERN.test(schoolId) ? "" : "Use 4 to 20 letters, numbers, or dashes, e.g. 2021-00123.";
    case "email": {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
      const host = email.split("@").pop();
      if (domain && host !== domain && !host.endsWith(`.${domain}`)) return `Use your university email (@${domain}).`;
      return "";
    }
    case "password":
      return passwordError(values.password, { name, email, schoolId });
    case "confirmPassword":
      return values.confirmPassword && values.confirmPassword === values.password ? "" : "Passwords do not match.";
    default:
      return "";
  }
}

function CheckIcon({ ok }) {
  return (
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${ok ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-400"}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="h-2.5 w-2.5">
        {ok ? <path d="M5 12l5 5 9-10" /> : <path d="M7 12h10" />}
      </svg>
    </span>
  );
}

export default function RegisterForm({ domain }) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [website, setWebsite] = useState(""); // honeypot: stays empty for real people
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const details = { name: values.name, email: values.email, schoolId: values.schoolId };
  const rules = checkPassword(values.password, details);
  const strength = passwordStrength(values.password, details);

  function update(field, value) {
    const next = { ...values, [field]: value };
    setValues(next);
    // Once a field has been left, re-check it as the user types so the error clears right away.
    if (touched[field]) setErrors((prev) => ({ ...prev, [field]: checkField(field, next, domain) }));
    if (field === "password" && touched.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: checkField("confirmPassword", next, domain) }));
    }
  }

  function leave(field) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: checkField(field, values, domain) }));
  }

  function showErrors(found) {
    setErrors(found);
    setTouched(Object.fromEntries(FIELDS.map((f) => [f, true])));
    // Move focus to the first field with a problem.
    const first = FIELDS.find((f) => found[f]);
    if (first) document.getElementById(first)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const found = Object.fromEntries(FIELDS.map((f) => [f, checkField(f, values, domain)]).filter(([, message]) => message));
    if (Object.keys(found).length > 0) {
      setFormError("Please fix the highlighted fields.");
      showErrors(found);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFormError(data.error || "Could not create your account. Please try again.");
        if (data.errors) showErrors(data.errors);
        setLoading(false);
        return;
      }
      router.replace(data.redirectTo || "/");
      router.refresh();
    } catch {
      setFormError("Cannot reach the server. Check your connection and try again.");
      setLoading(false);
    }
  }

  // Props shared by every text input.
  const field = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: (e) => update(name, e.target.value),
    onBlur: () => leave(name),
    "aria-invalid": Boolean(errors[name]),
    className: inputClass(errors[name]),
  });
  const describedBy = (name, hint) => [hint && `${name}-hint`, errors[name] && `${name}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Alert type="error">{formError}</Alert>

      <div>
        <label htmlFor="name" className={labelClass}>
          Full name
        </label>
        <input {...field("name")} type="text" autoComplete="name" maxLength={NAME_MAX} placeholder="Juan Dela Cruz" aria-describedby={describedBy("name")} />
        <FieldError id="name-error" message={errors.name} />
      </div>

      <div>
        <label htmlFor="schoolId" className={labelClass}>
          Student / Employee ID
        </label>
        <input
          {...field("schoolId")}
          className={`${inputClass(errors.schoolId)} font-mono uppercase placeholder:normal-case`}
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          placeholder="2021-00123"
          aria-describedby={describedBy("schoolId", true)}
        />
        {!errors.schoolId && (
          <p id="schoolId-hint" className="mt-1.5 text-xs text-slate-500">
            As shown on your school ID.
          </p>
        )}
        <FieldError id="schoolId-error" message={errors.schoolId} />
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          University email
        </label>
        <input
          {...field("email")}
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          maxLength={254}
          placeholder={`you@${domain || "university.edu"}`}
          aria-describedby={describedBy("email")}
        />
        <FieldError id="email-error" message={errors.email} />
      </div>

      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            {...field("password")}
            className={`${inputClass(errors.password)} pr-16`}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            aria-describedby={describedBy("password", true)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-1 right-1 rounded-md px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        {/* Strength bar + live checklist */}
        <div id="password-hint" className="mt-2.5">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${strength >= step ? STRENGTH[strength].bar : "bg-slate-200"}`}
                />
              ))}
            </div>
            <span className={`w-16 text-right text-xs font-medium ${STRENGTH[strength].text || "text-slate-400"}`} aria-live="polite">
              {STRENGTH[strength].label || "Strength"}
            </span>
          </div>
          <ul className="mt-2.5 space-y-1.5">
            {rules.map((rule) => (
              <li key={rule.id} className={`flex items-center gap-2 text-xs ${rule.ok ? "text-slate-700" : "text-slate-500"}`}>
                <CheckIcon ok={rule.ok} />
                {rule.label}
                <span className="sr-only">{rule.ok ? "(done)" : "(not yet)"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Tip: a short phrase of 3 or 4 random words is long and easy to remember.</p>
        </div>
        <FieldError id="password-error" message={errors.password} />
      </div>

      <div>
        <label htmlFor="confirmPassword" className={labelClass}>
          Confirm password
        </label>
        <input
          {...field("confirmPassword")}
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          aria-describedby={describedBy("confirmPassword")}
        />
        <FieldError id="confirmPassword-error" message={errors.confirmPassword} />
      </div>

      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <SubmitButton loading={loading} loadingText="Creating account..." className="w-full">
        Create account
      </SubmitButton>

      <p className="text-center text-xs leading-relaxed text-slate-500">
        By creating an account you agree to use LabFix only for reporting computer lab issues.
      </p>
    </form>
  );
}
