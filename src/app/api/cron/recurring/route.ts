import { dbConnect } from "@/lib/db";
import RecurringRule from "@/models/RecurringRule";
import Transaction from "@/models/Transaction";
import { addDays, addWeeks, addMonths } from "date-fns";

export async function POST() {
  await dbConnect();

  const now = new Date();
  const due = await RecurringRule.find({ isActive: true, nextRunAt: { $lte: now } }).lean();

  for (const r of due as any[]) {
    await Transaction.create({
      ...r.template,
      date: r.nextRunAt,
      createdById: r.createdById,
      recurringId: r._id,
    });

    let next = new Date(r.nextRunAt);
    if (r.pattern === "DAILY") next = addDays(next, r.interval || 1);
    if (r.pattern === "WEEKLY") next = addWeeks(next, r.interval || 1);
    if (r.pattern === "MONTHLY") next = addMonths(next, r.interval || 1);

    await RecurringRule.updateOne({ _id: r._id }, { $set: { nextRunAt: next } });
  }

  return Response.json({ ok: true, processed: due.length });
}
