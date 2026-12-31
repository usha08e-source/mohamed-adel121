const fs = require("fs");
const path = require("path");

function loadEnvLocal() {
  const envPath = path.join(__dirname, "..", ".env.local");
  const out = {};
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

function loadPg() {
  try {
    return require("pg");
  } catch {
    return null;
  }
}

async function listExistingUsers(env) {
  const pg = loadPg();
  if (!pg || !env.DATABASE_URL) return;
  const client = new pg.Client({ connectionString: env.DATABASE_URL });
  try {
    await client.connect();
    const res = await client.query(
      "SELECT email, email_confirmed_at, created_at FROM auth.users ORDER BY created_at DESC LIMIT 10;"
    );
    console.log("Existing Supabase Auth users:", res.rows);
  } catch (err) {
    console.warn("Could not list auth.users:", err.message);
  } finally {
    await client.end().catch(() => {});
  }
}

async function main() {
  const env = loadEnvLocal();
  const email = process.argv[2];
  const password = process.argv[3];

  const baseUrl = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!email || !password) {
    console.log("Usage: node scripts/create_admin.js <email> <password>");
    await listExistingUsers(env);
    return;
  }

  if (!baseUrl || (!serviceKey && !anonKey)) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or keys in .env.local");
    process.exitCode = 1;
    return;
  }

  if (serviceKey) {
    console.log("Creating confirmed admin user via Supabase Auth Admin API...");
    const res = await fetch(`${baseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
      }),
    });
    const text = await res.text();
    console.log(`Admin API -> HTTP ${res.status}: ${text}`);
    return;
  }

  console.log("No SUPABASE_SERVICE_ROLE_KEY set; trying public /auth/v1/signup...");
  const res = await fetch(`${baseUrl}/auth/v1/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
    body: JSON.stringify({ email, password }),
  });
  const text = await res.text();
  console.log(`Signup -> HTTP ${res.status}: ${text}`);

  // If email confirmation wasn't auto-enabled on self-hosted GoTrue, confirm it in auth.users via DATABASE_URL
  if (res.ok) {
    const pg = loadPg();
    if (pg && env.DATABASE_URL) {
      const client = new pg.Client({ connectionString: env.DATABASE_URL });
      try {
        await client.connect();
        await client.query(
          "UPDATE auth.users SET email_confirmed_at = COALESCE(email_confirmed_at, now()) WHERE email = $1;",
          [email]
        );
        console.log("Ensured email_confirmed_at is set for:", email);
      } catch (err) {
        console.warn("Note: could not auto-confirm email:", err.message);
      } finally {
        await client.end().catch(() => {});
      }
    }
  }
}

main();
