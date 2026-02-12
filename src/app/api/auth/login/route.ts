import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { dbConnect } from "@/lib/db";
import User from "@/models/User";

const COOKIE_NAME = "session";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ ok: false, message: "Email and password required" }, { status: 400 });
    }

    if (!process.env.JWT_SECRET) {
      return NextResponse.json({ ok: false, message: "JWT_SECRET missing" }, { status: 500 });
    }

    await dbConnect();

    const user: any = await User.findOne({ email }).lean();
    if (!user) {
      return NextResponse.json({ ok: false, message: "Invalid credentials" }, { status: 401 });
    }
    if (user.isActive === false) {
      return NextResponse.json({ ok: false, message: "Account disabled" }, { status: 403 });
    }

    const okPass = await bcrypt.compare(password, user.passwordHash || "");
    if (!okPass) {
      return NextResponse.json({ ok: false, message: "Invalid credentials" }, { status: 401 });
    }

    const token = jwt.sign(
      {
        id: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const res = NextResponse.json({
      ok: true,
      user: { id: String(user._id), email: user.email, name: user.name, role: user.role },
    });

    // ✅ IMPORTANT cookie settings
    res.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: false, // localhost
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return res;
  } catch (e: any) {
    console.error("LOGIN_ERROR:", e);
    return NextResponse.json({ ok: false, message: e?.message || "LOGIN_FAILED" }, { status: 500 });
  }
}
