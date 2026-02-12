import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Transaction from "@/models/Transaction";
import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";
import { ok, fail, safeError } from "@/lib/api";

export async function GET(req: any) {
  try {
    const u = requireMinRole(readSession(req), "VIEWER");
    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const walletId = searchParams.get("walletId");

    await dbConnect();

    const q: any = { createdById: u.id };
    if (walletId) q.walletId = walletId;
    if (from || to) q.date = {};
    if (from) q.date.$gte = new Date(from);
    if (to) q.date.$lte = new Date(to);

    const rows = await Transaction.find(q).sort({ date: -1 }).limit(300).lean();
    return ok({ rows });
  } catch (e: any) {
    return fail("TRANSACTIONS_GET_FAILED", 500, { error: safeError(e) });
  }
}
