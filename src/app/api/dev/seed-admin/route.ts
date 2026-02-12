import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";

export async function POST() {
  await dbConnect();

  const email = "admin@cashbook.local";
  const exists = await User.findOne({ email }).lean();
  if (exists) return NextResponse.json({ ok: true, message: "Admin already exists" });

  const passwordHash = await bcrypt.hash("Admin@123", 10);
  await User.create({
    name: "Admin",
    email,
    passwordHash,
    role: "ADMIN",
    isActive: true,
  });

  return NextResponse.json({ ok: true, email, password: "Admin@123" });
}
