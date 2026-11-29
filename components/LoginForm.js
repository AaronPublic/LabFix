"use client";
// Email + password form. Sends the data to POST /api/auth/login.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { REGISTERED_EMAIL_KEY } from "@/lib/constants";
import { inputClass, labelClass } from "@/lib/ui";
import Alert from "./Alert";
import SubmitButton from "./SubmitButton";

// justRegistered: the user just signed up. Fill in their email and greet them on Home.
export default function LoginForm({ justRegistered = false }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!justRegistered) return;
    let saved = "";
    try {
      saved = sessionStorage.getItem(REGISTERED_EMAIL_KEY) || "";
      sessionStorage.removeItem(REGISTERED_EMAIL_KEY);
    } catch {}
    if (saved) {
      setEmail(saved);
      document.getElementById("password")?.focus();
    }
  }, [justRegistered]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Invalid email or password");
        setLoading(false);
        return;
      }
      const home = data.redirectTo || "/";
      // First login after sign-up: Home shows a welcome message.
      router.replace(justRegistered && home === "/" ? "/?welcome=1" : home);
      router.refresh();
    } catch {
      setError("Cannot reach the server. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Alert type="error">{error}</Alert>

      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@university.edu"
          className={inputClass()}
        />
      </div>

      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputClass()} pr-16`}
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
      </div>

      <SubmitButton loading={loading} loadingText="Logging in..." className="w-full">
        Log in
      </SubmitButton>
    </form>
  );
}
