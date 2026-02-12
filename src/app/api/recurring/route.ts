import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";
import RecurringRule from "@/models/RecurringRule";

export async function GET(req: any) {
  const u = requireMinRole(readSession(req), "VIEWER");
  await dbConnect();
  const rows = await RecurringRule.find({ ownerId: u.id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ ok: true, rows });
}

export async function POST(req: any) {
  const u = requireMinRole(readSession(req), "STAFF");
  const body = await req.json();

  // expected fields:
  // pattern, interval, nextRunAt, template{type,walletId,toWalletId?,categoryId?,amount,note}
  await dbConnect();

  const created = await RecurringRule.create({
    ...body,
    ownerId: u.id,
    createdById: u.id,
  });

  return NextResponse.json({ ok: true, row: created });
}

export async function PATCH(req: any) {
  const u = requireMinRole(readSession(req), "MANAGER");
  const body = await req.json();
  const { id, ...patch } = body;

  if (!id) return NextResponse.json({ ok: false, message: "Missing id" }, { status: 400 });

  await dbConnect();

  const updated = await RecurringRule.findOneAndUpdate(
    { _id: id, ownerId: u.id },
    { $set: patch },
    { new: true }
  ).lean();

  if (!updated) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, row: updated });
}
