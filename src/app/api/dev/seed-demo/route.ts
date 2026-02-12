import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import User from "@/models/User";
import Wallet from "@/models/Wallet";
import Category from "@/models/Category";
import Transaction from "@/models/Transaction";

function d(yyyy_mm_dd: string) {
  return new Date(yyyy_mm_dd + "T00:00:00.000Z");
}

export async function POST() {
  await dbConnect();

  // use seeded admin as owner
  const admin = await User.findOne({ email: "admin@cashbook.local" }).lean();
  if (!admin) {
    return NextResponse.json(
      { ok: false, message: "Seed admin first: POST /api/dev/seed-admin" },
      { status: 400 }
    );
  }

  const ownerId = String(admin._id);

  // prevent duplicate seed
  const already = await Wallet.countDocuments({ ownerId });
  if (already > 0) {
    return NextResponse.json({ ok: true, message: "Demo already seeded (wallets exist)", ownerId });
  }

  // Wallets
  const [cash, bank, upi] = await Wallet.create([
    { ownerId, name: "Cash", currency: "INR", openingBalance: 5000, isActive: true },
    { ownerId, name: "Bank", currency: "INR", openingBalance: 25000, isActive: true },
    { ownerId, name: "UPI", currency: "INR", openingBalance: 2000, isActive: true },
  ]);

  // Categories
  const cats = await Category.create([
    { ownerId, type: "INCOME", name: "Sales" },
    { ownerId, type: "INCOME", name: "Service Income" },
    { ownerId, type: "INCOME", name: "Other Income" },

    { ownerId, type: "EXPENSE", name: "Fuel" },
    { ownerId, type: "EXPENSE", name: "Rent" },
    { ownerId, type: "EXPENSE", name: "Office" },
    { ownerId, type: "EXPENSE", name: "Repair" },
    { ownerId, type: "EXPENSE", name: "Groceries" },
  ]);

  const cat = (name: string) => String(cats.find((c: any) => c.name === name)!._id);

  // Transactions (this month-ish)
  await Transaction.create([
    {
      createdById: ownerId,
      type: "INCOME",
      walletId: String(bank._id),
      categoryId: cat("Sales"),
      amount: 12000,
      note: "Shop sales",
      date: d("2026-02-02"),
    },
    {
      createdById: ownerId,
      type: "EXPENSE",
      walletId: String(cash._id),
      categoryId: cat("Fuel"),
      amount: 1500,
      note: "Bike fuel",
      date: d("2026-02-03"),
    },
    {
      createdById: ownerId,
      type: "EXPENSE",
      walletId: String(bank._id),
      categoryId: cat("Rent"),
      amount: 8000,
      note: "Office rent",
      date: d("2026-02-05"),
    },
    {
      createdById: ownerId,
      type: "INCOME",
      walletId: String(upi._id),
      categoryId: cat("Service Income"),
      amount: 2400,
      note: "Service payment",
      date: d("2026-02-06"),
    },
    {
      createdById: ownerId,
      type: "TRANSFER",
      walletId: String(bank._id),
      toWalletId: String(cash._id),
      amount: 3000,
      note: "Withdraw cash",
      date: d("2026-02-07"),
    },
    {
      createdById: ownerId,
      type: "EXPENSE",
      walletId: String(cash._id),
      categoryId: cat("Groceries"),
      amount: 950,
      note: "Snacks/tea",
      date: d("2026-02-08"),
    },
  ]);

  return NextResponse.json({
    ok: true,
    message: "Demo seeded",
    ownerId,
    wallets: ["Cash", "Bank", "UPI"],
    categories: cats.map((c: any) => c.name),
    txns: 6,
  });
}
