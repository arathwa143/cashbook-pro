import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import Wallet from "@/models/Wallet";
import Category from "@/models/Category";
import Transaction from "@/models/Transaction";
import RecurringRule from "@/models/RecurringRule";

export async function POST() {
  await dbConnect();

  const admin = await User.findOne({ email: "admin@cashbook.local" }).lean();
  if (!admin) return NextResponse.json({ ok: false, message: "Admin not found" }, { status: 404 });

  const ownerId = String(admin._id);

  await Promise.all([
    Wallet.deleteMany({ ownerId }),
    Category.deleteMany({ ownerId }),
    Transaction.deleteMany({ createdById: ownerId }),
    RecurringRule.deleteMany({ ownerId }),
  ]);

  return NextResponse.json({ ok: true, message: "Demo reset done" });
}
