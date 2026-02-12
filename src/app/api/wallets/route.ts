import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Wallet from "@/models/Wallet";
import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";

export async function GET(req: any) {
  const u = requireMinRole(readSession(req), "VIEWER");
  await dbConnect();
  const rows = await Wallet.find({ ownerId: u.id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ ok: true, rows });
}

export async function POST(req: any) {
  const u = requireMinRole(readSession(req), "STAFF");
  const body = await req.json();
  await dbConnect();
  const created = await Wallet.create({ ...body, ownerId: u.id });
  return NextResponse.json({ ok: true, row: created });
}

// ✅ ADD THIS
export async function PATCH(req: any) {
  const u = requireMinRole(readSession(req), "MANAGER");
  const body = await req.json();
  const { id, ...patch } = body;

  if (!id) return NextResponse.json({ ok: false, message: "Missing id" }, { status: 400 });

  await dbConnect();

  const updated = await Wallet.findOneAndUpdate(
    { _id: id, ownerId: u.id },
    { $set: patch },
    { new: true }
  ).lean();

  if (!updated) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, row: updated });
}
