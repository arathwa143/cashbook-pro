import mongoose, { Schema, type InferSchemaType } from "mongoose";

const TransactionSchema = new Schema(
  {
    type: { type: String, enum: ["INCOME", "EXPENSE", "TRANSFER"], required: true },
    walletId: { type: Schema.Types.ObjectId, ref: "Wallet", required: true, index: true },
    toWalletId: { type: Schema.Types.ObjectId, ref: "Wallet" }, // only for TRANSFER
    categoryId: { type: Schema.Types.ObjectId, ref: "Category" },
    amount: { type: Number, required: true },
    note: { type: String, default: "" },
    date: { type: Date, required: true, index: true },
    createdById: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    recurringId: { type: Schema.Types.ObjectId, ref: "RecurringRule" },
  },
  { timestamps: true }
);

export type TransactionT = InferSchemaType<typeof TransactionSchema>;
export default mongoose.models.Transaction || mongoose.model("Transaction", TransactionSchema);
