// Nahraje 6 ukázkových nálezů ve 3 skupinách (vlastní ilustrace ze seed/) k účtu SEED_EMAIL.
// Účet musí existovat (zaregistrujte ho v appce). Spouštět ručně: npm run db:seed
// Potřebuje DATABASE_URL a STORAGE_* z .env.example. Opakované spuštění nic nezdvojí.
import { readFile } from "node:fs/promises";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";

const email = process.env.SEED_EMAIL || "demo@poznavacka-demo.cz";
const dir = new URL("../seed/", import.meta.url);
const finds = JSON.parse(await readFile(new URL("nalezy.json", dir), "utf8"));

const s3 = new S3Client({
  endpoint: process.env.STORAGE_ENDPOINT,
  region: process.env.STORAGE_REGION || "eu-central-1",
  credentials: { accessKeyId: process.env.STORAGE_ACCESS_KEY_ID, secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY },
  forcePathStyle: true,
});
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const { rows: users } = await client.query(`SELECT id::text FROM neon_auth."user" WHERE email = $1`, [email]);
if (!users.length) throw new Error(`Účet ${email} neexistuje – nejdřív se zaregistrujte.`);
const userId = users[0].id;

for (const f of finds) {
  const key = `${userId}/seed-${f.file}`;
  const exists = await client.query("SELECT 1 FROM observations WHERE user_id = $1 AND storage_path = $2", [userId, key]);
  if (exists.rowCount) {
    console.log(`seed: „${f.name_cs}“ už existuje`);
    continue;
  }
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.STORAGE_BUCKET || "nalezy",
      Key: key,
      Body: await readFile(new URL(f.file, dir)),
      ContentType: "image/jpeg",
    }),
  );
  await client.query(
    `INSERT INTO observations (user_id, storage_path, "group", name_cs, name_lat, confidence, alternatives, description, observed_at, place, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, current_date - $9::int, $10, $11)`,
    [userId, key, f.group, f.name_cs, f.name_lat, f.confidence, JSON.stringify(f.alternatives), f.description, f.days_ago, f.place, f.note],
  );
  console.log(`seed: „${f.name_cs}“`);
}

await client.end();
console.log("seed: hotovo");
