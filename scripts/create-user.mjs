// Creates a LabFix account in the MySQL database.
//
// Usage (on the EC2 server, inside the project folder):
//   node --env-file=.env.local scripts/create-user.mjs --role it_support --name "Maria Santos" --email maria@school.edu
//   node --env-file=.env.local scripts/create-user.mjs --role reporter   --name "Juan Dela Cruz" --email juan@school.edu --school-id 2021-00123
//
// Students and faculty can also sign up themselves at /register (Reporter only).
// IT Support accounts can ONLY be made with this script.
//
// It asks for the password (typed text is hidden) and stores only its
// scrypt hash, never the password itself.
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import mysql from "mysql2/promise";

const KEY_LENGTH = 64; // must match lib/password.js
const ROLES = ["reporter", "it_support"];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${hash}`;
}

// Read a line from the terminal without showing what is typed.
// Text that arrives after the Enter key is kept for the next question.
let leftover = "";
function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    let value = "";

    const finish = () => {
      stdin.off("data", onData);
      stdin.setRawMode?.(false);
      stdin.pause();
      stdout.write("\n");
      resolve(value);
    };

    // Returns true when the line is complete.
    const take = (text) => {
      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === "\r" || char === "\n" || char === "\u0004") {
          leftover = text.slice(text[i + 1] === "\n" && char === "\r" ? i + 2 : i + 1);
          return true;
        }
        if (char === "\u0003") process.exit(1); // Ctrl+C
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
      return false;
    };

    const onData = (chunk) => {
      if (take(chunk)) finish();
    };

    const saved = leftover;
    leftover = "";
    if (saved && take(saved)) {
      stdout.write("\n");
      resolve(value);
      return;
    }
    stdin.setRawMode?.(true);
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
    stdin.resume();
  });
}

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: { role: { type: "string" }, name: { type: "string" }, email: { type: "string" }, "school-id": { type: "string" } },
});

const role = values.role;
const name = values.name?.trim();
const email = values.email?.trim().toLowerCase();
const schoolId = values["school-id"]?.trim().toUpperCase() || null;

if (!ROLES.includes(role)) fail(`--role must be one of: ${ROLES.join(", ")}`);
if (!name) fail('--name is required, e.g. --name "Maria Santos"');
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("--email must be a valid email address");
if (schoolId && !/^[A-Z0-9-]{4,20}$/.test(schoolId)) fail("--school-id must be 4 to 20 letters, numbers, or dashes");
if (!process.env.DB_HOST) fail("DB_HOST is not set. Run with: node --env-file=.env.local scripts/create-user.mjs ...");

const password = await askHidden("Password (at least 8 characters): ");
if (password.length < 8) fail("Password must be at least 8 characters.");
const again = await askHidden("Type the password again: ");
if (again !== password) fail("Passwords do not match.");

const ssl =
  process.env.DB_SSL === "false"
    ? undefined
    : process.env.DB_SSL_CA
      ? { ca: readFileSync(process.env.DB_SSL_CA, "utf8"), rejectUnauthorized: true }
      : { rejectUnauthorized: false };

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl,
});

try {
  await conn.query("INSERT INTO users (id, name, email, school_id, role, password_hash) VALUES (?, ?, ?, ?, ?, ?)", [
    crypto.randomUUID(),
    name,
    email,
    schoolId,
    role,
    hashPassword(password),
  ]);
  console.log(`Created ${role} account for ${name} <${email}>.`);
} catch (error) {
  fail(error.code === "ER_DUP_ENTRY" ? `An account with this email or school ID already exists.` : error.message);
} finally {
  await conn.end();
}
