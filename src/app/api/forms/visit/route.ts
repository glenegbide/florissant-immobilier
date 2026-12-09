// Fixed address for the visit confirmation form (survives site updates,
// unlike a server action whose id changes with every build).
import { submitVisitConfirmation } from "@/app/[locale]/confirmation-visite/actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch (e) {
    console.error("[api/visit] body unreadable", e);
    return Response.json({ ok: false, error: "network" });
  }
  try {
    return Response.json(await submitVisitConfirmation({ ok: false }, fd));
  } catch (e) {
    console.error("[api/visit] failed", e);
    return Response.json({ ok: false, error: "generic" });
  }
}
