// Password rules, shared by the sign-up form (live checklist) and the
// server (the real check). Follows NIST 800-63B: a minimum length and a
// block list, but no forced "1 uppercase + 1 symbol" rules.
// No Node-only imports here, so this file also runs in the browser.
import { COMMON_PASSWORDS } from "./common-passwords";
import { PASSWORD_MAX, PASSWORD_MIN } from "./constants";

// Parts of the user's own details that should not appear in the password:
// each word of the name, the part of the email before "@", and the ID.
function personalParts({ name = "", email = "", schoolId = "" }) {
  return [...name.split(/\s+/), email.split("@")[0], schoolId]
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length >= 3);
}

// Returns each rule with whether it passes: [{ id, label, ok }]
export function checkPassword(password, details = {}) {
  const lower = password.toLowerCase();
  return [
    { id: "length", label: `At least ${PASSWORD_MIN} characters`, ok: password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX },
    { id: "common", label: "Not a common password", ok: password.length > 0 && !COMMON_PASSWORDS.has(lower) },
    { id: "personal", label: "Doesn't contain your name, email or ID", ok: password.length > 0 && !personalParts(details).some((part) => lower.includes(part)) },
  ];
}

// The first problem as a sentence, or "" if the password is allowed.
export function passwordError(password, details = {}) {
  if (!password) return "Create a password.";
  if (password.length > PASSWORD_MAX) return `Password must be ${PASSWORD_MAX} characters or less.`;
  const failed = checkPassword(password, details).find((rule) => !rule.ok);
  if (!failed) return "";
  if (failed.id === "length") return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (failed.id === "common") return "This password is too common. Choose a harder one to guess.";
  return "Don't use your name, email or ID in your password.";
}

// 0 to 4, for the strength bar. Length counts the most; mixing kinds of
// characters adds a little. Only a hint for the user.
export function passwordStrength(password, details = {}) {
  if (!password) return 0;
  if (passwordError(password, details)) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let score = 2;
  if (password.length >= 12 || (password.length >= 10 && kinds >= 3)) score = 3;
  if (password.length >= 16 || (password.length >= 12 && kinds >= 3)) score = 4;
  return score;
}
