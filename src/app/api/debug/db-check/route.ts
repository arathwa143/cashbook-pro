import { ok, fail, safeError } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import Wallet from "@/models/Wallet";
import Transaction from "@/models/Transaction";
import Category from "@/models/Category";
import { readSession } from "@/lib/auth";

export async function GET(req: any) {
  try {
    await dbConnect();
    const s = readSession(req);

    const walletCount = s ? await Wallet.countDocuments({ ownerId: s.id }) : 0;
    const categoryCount = s ? await Category.countDocuments({ ownerId: s.id }) : 0;
    const txnCount = s ? await Transaction.countDocuments({ createdById: s.id }) : 0;

    return ok({ walletCount, categoryCount, txnCount });
  } catch (e: any) {
    return fail("DB_CHECK_FAILED", 500, { error: safeError(e) });
  }
}
