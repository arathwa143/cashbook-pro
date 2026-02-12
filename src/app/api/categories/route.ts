import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Category from "@/models/Category";
import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";

export async function GET(req: any) {
  const u = requireMinRole(readSession(req), "VIEWER");
  await dbConnect();
  const rows = await Category.find({ ownerId: u.id }).sort({ type: 1, name: 1 }).lean();
  return NextResponse.json({ ok: true, rows });
}

export async function POST(req: any) {
  const u = requireMinRole(readSession(req), "STAFF");
  const body = await req.json();
  await dbConnect();
  const created = await Category.create({ ...body, ownerId: u.id });
  return NextResponse.json({ ok: true, row: created });
}
