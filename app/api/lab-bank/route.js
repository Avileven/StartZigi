// StartZig Lab (30.12): GET /api/lab-bank?d=<domain id> -> the ready FAQ, price plans and Messages chat of that domain.
// Public and free (no AI). Unknown id -> 404, and the demo keeps whatever the AI wrote.
import { BANK } from "./bank.js";

export async function GET(req) {
  const id = new URL(req.url).searchParams.get("d") || "";
  const d = Object.prototype.hasOwnProperty.call(BANK, id) ? BANK[id] : null;
  if (!d) return Response.json({ error: "unknown domain" }, { status: 404 });
  return Response.json({ id, ...d }, { headers: { "cache-control": "public, max-age=3600" } });
}
