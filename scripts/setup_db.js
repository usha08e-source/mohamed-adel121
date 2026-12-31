const fs = require("fs");
const path = require("path");

function loadPg() {
  try {
    return require("pg");
  } catch {
    const tempPg = path.join(process.env.TEMP || "", "pgtmp", "node_modules", "pg");
    try {
      return require(tempPg);
    } catch {
      const siblingPg = path.join(__dirname, "..", "..", "تقارير", "node_modules", "pg");
      return require(siblingPg);
    }
  }
}

function resolveConnectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  const envLocalPath = path.join(__dirname, "..", ".env.local");
  if (fs.existsSync(envLocalPath)) {
    const envContent = fs.readFileSync(envLocalPath, "utf8");
    const match = envContent.match(/^DATABASE_URL=(.+)$/m);
    if (match && match[1]) return match[1].trim().replace(/^["']|["']$/g, "");
  }

  // Fallback: read the existing self-hosted Postgres connection string from sibling project تقارير
  const siblingSetup = path.join(__dirname, "..", "..", "تقارير", "setup_db.js");
  if (fs.existsSync(siblingSetup)) {
    const content = fs.readFileSync(siblingSetup, "utf8");
    const match = content.match(/postgresql:\/\/[^\s'"]+/);
    if (match && match[0]) return match[0];
  }

  throw new Error("Could not find DATABASE_URL in .env.local or sibling تقارير/setup_db.js");
}

function loadPublicEnv() {
  const envLocalPath = path.join(__dirname, "..", ".env.local");
  if (!fs.existsSync(envLocalPath)) return {};
  const content = fs.readFileSync(envLocalPath, "utf8");
  const out = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

async function main() {
  const { Client } = loadPg();
  const connectionString = resolveConnectionString();
  const schemaPath = path.join(__dirname, "..", "supabase", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  const client = new Client({ connectionString });
  try {
    console.log("Connecting to PostgreSQL...");
    await client.connect();
    console.log("Connected! Running supabase/schema.sql...");
    await client.query(sql);

    const rowRes = await client.query(
      "SELECT id, recipient_name, sender_name, date_label, relationship_start_date, passcode_enabled, jsonb_array_length(love_reasons) AS reasons_count FROM public.letter WHERE id = 1;"
    );
    console.log("Table public.letter ready:", rowRes.rows);

    const viewsRes = await client.query("SELECT count(*)::int AS count FROM public.letter_views;");
    console.log("Table public.letter_views ready, rows:", viewsRes.rows[0]?.count ?? 0);

    const repliesRes = await client.query("SELECT count(*)::int AS count FROM public.letter_replies;");
    console.log("Table public.letter_replies ready, rows:", repliesRes.rows[0]?.count ?? 0);

    const bucketRes = await client.query("SELECT id, public FROM storage.buckets WHERE id = 'letter';");
    console.log("Storage bucket 'letter':", bucketRes.rows);
  } catch (err) {
    console.error("Database setup error:", err.message);
    process.exitCode = 1;
    return;
  } finally {
    await client.end().catch(() => {});
  }

  // Test Supabase REST API (PostgREST)
  const env = loadPublicEnv();
  if (env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const restUrl = `${env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "")}/rest/v1/letter?select=id,recipient_name&id=eq.1`;
    try {
      const res = await fetch(restUrl, {
        headers: {
          apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
      });
      const text = await res.text();
      console.log(`REST API test -> HTTP ${res.status}: ${text}`);
    } catch (err) {
      console.error("REST API test failed:", err.message);
    }
  }
}

main();
