// Fixed address for the business introducer form (survives site updates,
// unlike a server action whose id changes with every build).
import { submitIntroducer } from "@/lib/introducer-submit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch (e) {
    console.error("[api/introducer] body unreadable", e);
    return Response.json({ ok: false, error: "network" });
  }
  try {
    return Response.json(await submitIntroducer(fd, req.headers));
  } catch (e) {
    console.error("[api/introducer] failed", e);
    return Response.json({ ok: false, error: "generic" });
  }
}
