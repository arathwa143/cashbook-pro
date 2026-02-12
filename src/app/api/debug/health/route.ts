import { ok, fail, safeError } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { readSession } from "@/lib/auth";

export async function GET(req: any) {
  try {
    const env = {
      hasMongo: !!process.env.MONGODB_URI,
      hasJwt: !!process.env.JWT_SECRET,
      nodeEnv: process.env.NODE_ENV,
    };

    let db = { ok: false, message: "not tested" };
    try {
      await dbConnect();
      db = { ok: true, message: "connected" };
    } catch (e: any) {
      db = { ok: false, message: safeError(e) };
    }

    const user = readSession(req); // may be null (not logged in)

    return ok({ env, db, user });
  } catch (e: any) {
    return fail("HEALTH_CHECK_FAILED", 500, { error: safeError(e) });
  }
}
