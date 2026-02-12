import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";

function cleanUser(u: any) {
  return {
    _id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
  };
}

export async function GET(req: any) {
  const me = requireMinRole(readSession(req), "ADMIN");
  await dbConnect();

  const rows = await User.find({})
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return NextResponse.json({ ok: true, rows: rows.map(cleanUser), me });
}

export async function POST(req: any) {
  requireMinRole(readSession(req), "ADMIN");
  const body = await req.json();

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const role = (body.role || "STAFF") as "ADMIN" | "MANAGER" | "STAFF" | "VIEWER";

  if (!name || !email || password.length < 6) {
    return NextResponse.json(
      { ok: false, message: "Name, email and password (min 6) required." },
      { status: 400 }
    );
  }

  await dbConnect();

  const exists = await User.findOne({ email }).lean();
  if (exists) {
    return NextResponse.json({ ok: false, message: "Email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await User.create({
    name,
    email,
    passwordHash,
    role,
    isActive: true,
  });

  return NextResponse.json({ ok: true, row: cleanUser(created) });
}

export async function PATCH(req: any) {
  requireMinRole(readSession(req), "ADMIN");
  const body = await req.json();

  const id = String(body.id || "");
  if (!id) return NextResponse.json({ ok: false, message: "Missing id" }, { status: 400 });

  const patch: any = {};
  if (body.role) patch.role = body.role;
  if (typeof body.isActive === "boolean") patch.isActive = body.isActive;
  if (body.name) patch.name = String(body.name).trim();

  await dbConnect();

  const updated = await User.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
  if (!updated) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });

  return NextResponse.json({ ok: true, row: cleanUser(updated) });
}
