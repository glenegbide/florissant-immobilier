// Fixed address for the registration / dossier forms. Unlike a server action,
// whose id changes with every build, this URL never changes: a client who
// opened the page before a site update can still send their form.
import { submitDossier } from "@/app/[locale]/dossier/actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch (e) {
    // Upload cut off before it fully arrived: the client keeps everything
    // (autosave on their phone) and is asked to press send again.
    console.error("[api/dossier] body unreadable", e);
    return Response.json({ ok: false, error: "network" });
  }
  try {
    return Response.json(await submitDossier({ ok: false }, fd));
  } catch (e) {
    console.error("[api/dossier] failed", e);
    return Response.json({ ok: false, error: "generic" });
  }
}
