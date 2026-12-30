// Minimal Airtable client for the CRM base ("Florissant CRM" → table "Clients").
// The access token lives in the AIRTABLE_TOKEN environment variable, never in code.
const BASE_ID = process.env.AIRTABLE_BASE_ID || "appYhduckxKToARmG";
const TABLE = process.env.AIRTABLE_TABLE || "Clients";

export type AirtableFields = Record<string, string | number | boolean | string[]>;

export function airtableConfigured(): boolean {
  return Boolean(process.env.AIRTABLE_TOKEN);
}

function headers(token: string) {
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Creates one record (in "Clients" unless another table is named).
 *  Returns its id on success, null otherwise; never throws.
 *
 *  Never loses data on a bad field: if Airtable refuses a field (unknown
 *  name, value it cannot accept), that field is moved into "Notes" and the
 *  record is sent again. Network errors, timeouts, 429 and 5xx are retried. */
export async function createCrmRecord(
  fields: AirtableFields,
  table: string = TABLE
): Promise<string | null> {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) {
    console.error("[airtable] AIRTABLE_TOKEN missing: record not sent");
    return null;
  }
  const current: AirtableFields = { ...fields };
  const moved: string[] = [];
  for (let attempt = 0; attempt < 8; attempt++) {
    const body = { ...current };
    if (moved.length) {
      const prev = typeof body.Notes === "string" && body.Notes ? body.Notes + "\n\n" : "";
      body.Notes = prev + "⚠ Champs refusés par Airtable, recopiés ici :\n" + moved.join("\n");
    }
    try {
      const res = await fetch(
        `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(table)}`,
        {
          method: "POST",
          headers: headers(token),
          // typecast lets Airtable match (or create) select options by name.
          body: JSON.stringify({ records: [{ fields: body }], typecast: true }),
          signal: AbortSignal.timeout(15000),
          cache: "no-store",
        }
      );
      if (res.ok) {
        const json = (await res.json()) as { records?: { id: string }[] };
        return json.records?.[0]?.id ?? null;
      }
      const text = await res.text();
      console.error("[airtable] create failed", res.status, text);
      if (res.status === 422) {
        // e.g. Unknown field name: "X" / Field "X" cannot accept the provided value
        let message = text;
        try {
          message = (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? text;
        } catch {}
        // Field names appear in quotes in Airtable's message.
        const name = Array.from(message.matchAll(/"+([^"]+)"+/g))
          .map((m) => m[1])
          .find((n) => n in current && n !== "Notes");
        if (name) {
          moved.push(`${name} : ${String(current[name])}`);
          delete current[name];
          continue;
        }
        // Unclear which field: keep only the first one (the client's name)
        // and copy everything else as text into Notes.
        const keys = Object.keys(current);
        if (keys.length > 1) {
          for (const k of keys.slice(1)) {
            if (k !== "Notes") moved.push(`${k} : ${String(current[k])}`);
            if (k !== "Notes") delete current[k];
          }
          continue;
        }
        return null;
      }
      if (res.status === 401 || res.status === 403 || res.status === 404) return null;
    } catch (e) {
      console.error("[airtable] create error", e);
    }
    await sleep(800 * (attempt + 1)); // network / 429 / 5xx: wait and retry
  }
  return null;
}

/** Appends a line to the record's "Notes" field. Never throws. */
export async function appendCrmNote(recordId: string, text: string, table: string = TABLE): Promise<void> {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) return;
  try {
    const url = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(table)}/${recordId}`;
    const got = await fetch(url, { headers: headers(token), signal: AbortSignal.timeout(10000), cache: "no-store" });
    const prev = got.ok ? (((await got.json()) as { fields?: { Notes?: string } }).fields?.Notes ?? "") : "";
    await fetch(url, {
      method: "PATCH",
      headers: headers(token),
      body: JSON.stringify({ fields: { Notes: prev ? `${prev}\n${text}` : text } }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
  } catch (e) {
    console.error("[airtable] note error", e);
  }
}

/** Updates the record whose "Référence" equals ref. Returns true on success. */
export async function updateCrmByReference(ref: string, fields: AirtableFields): Promise<boolean> {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token || !/^FL-[A-Z0-9]{5}$/.test(ref)) return false;
  try {
    const formula = encodeURIComponent(`{Référence} = "${ref}"`);
    const found = await fetch(
      `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE)}?maxRecords=1&filterByFormula=${formula}`,
      { headers: headers(token), signal: AbortSignal.timeout(10000), cache: "no-store" }
    );
    if (!found.ok) return false;
    const id = ((await found.json()) as { records?: { id: string }[] }).records?.[0]?.id;
    if (!id) return false;
    const res = await fetch(
      `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE)}/${id}`,
      {
        method: "PATCH",
        headers: headers(token),
        body: JSON.stringify({ fields, typecast: true }),
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      }
    );
    if (!res.ok) console.error("[airtable] update failed", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("[airtable] update error", e);
    return false;
  }
}

/** Attaches one file to an attachment field, with retries. If it still
 *  cannot be attached (Airtable limit 5 MB, error), a line is added to the
 *  record's "Notes" so the missing file is never silent. */
export async function uploadCrmAttachment(
  recordId: string,
  fieldName: string,
  file: { name: string; type: string; bytes: Uint8Array },
  table: string = TABLE,
  whereNote = ""
): Promise<boolean> {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) return false;
  let why = "trop lourd pour Airtable (max 5 Mo)";
  if (file.bytes.byteLength <= 5 * 1024 * 1024) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(
          `https://content.airtable.com/v0/${BASE_ID}/${recordId}/${encodeURIComponent(fieldName)}/uploadAttachment`,
          {
            method: "POST",
            headers: headers(token),
            body: JSON.stringify({
              contentType: file.type || "application/octet-stream",
              filename: file.name,
              file: Buffer.from(file.bytes).toString("base64"),
            }),
            signal: AbortSignal.timeout(45000),
            cache: "no-store",
          }
        );
        if (res.ok) return true;
        why = `erreur Airtable ${res.status}`;
        console.error("[airtable] upload failed", res.status, await res.text());
      } catch (e) {
        why = "connexion interrompue";
        console.error("[airtable] upload error", e);
      }
      await sleep(1500 * (attempt + 1));
    }
  }
  await appendCrmNote(
    recordId,
    `⚠ Document non joint dans « ${fieldName} » : ${file.name} (${Math.round(file.bytes.byteLength / 1024)} Ko, ${why}).${whereNote ? " " + whereNote : ""}`,
    table
  );
  return false;
}
