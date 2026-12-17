// GET /api/health: used by Coolify and Docker to check the server is up. No sign-in needed.
import { connection } from "next/server";
import { healthReport } from "@/lib/health";

export async function GET() {
  // Answer at request time, never from a copy made during the build.
  await connection();
  return Response.json(healthReport({ SOURCE_COMMIT: process.env.SOURCE_COMMIT }), {
    headers: { "Cache-Control": "no-store" },
  });
}
