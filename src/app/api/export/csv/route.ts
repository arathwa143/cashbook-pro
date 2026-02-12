import { readSession } from "@/lib/auth";
import { requireMinRole } from "@/lib/rbac";
import { dbConnect } from "@/lib/db";
import Transaction from "@/models/Transaction";

export async function GET(req: any) {
  const u = requireMinRole(readSession(req), "VIEWER");
  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month"); // YYYY-MM

  await dbConnect();

  const start = month ? new Date(`${month}-01T00:00:00.000Z`) : new Date("2000-01-01");
  const end = month ? new Date(new Date(start).setMonth(start.getMonth() + 1)) : new Date();

  const rows = await Transaction.find({
    createdById: u.id,
    date: { $gte: start, $lt: end },
  }).sort({ date: 1 }).lean();

  const header = "date,type,amount,note,walletId,categoryId\n";
  const csv =
    header +
    rows
      .map((r: any) =>
        [
          new Date(r.date).toISOString(),
          r.type,
          r.amount,
          (r.note || "").replaceAll('"', '""'),
          r.walletId,
          r.categoryId || "",
        ].map((x) => `"${String(x)}"`).join(",")
      )
      .join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="transactions_${month || "all"}.csv"`,
    },
  });
}
