import mongoose, { Schema, type InferSchemaType } from "mongoose";

const RecurringRuleSchema = new Schema(
  {
    isActive: { type: Boolean, default: true },
    pattern: { type: String, enum: ["DAILY", "WEEKLY", "MONTHLY"], required: true },
    interval: { type: Number, default: 1 }, // every 1 week/month...
    nextRunAt: { type: Date, required: true, index: true },

    template: {
      type: {
        type: String,
        enum: ["INCOME", "EXPENSE", "TRANSFER"],
        required: true,
      },
      walletId: { type: Schema.Types.ObjectId, ref: "Wallet", required: true },
      toWalletId: { type: Schema.Types.ObjectId, ref: "Wallet" },
      categoryId: { type: Schema.Types.ObjectId, ref: "Category" },
      amount: { type: Number, required: true },
      note: { type: String, default: "" },
    },

    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdById: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

export type RecurringRuleT = InferSchemaType<typeof RecurringRuleSchema>;
export default mongoose.models.RecurringRule || mongoose.model("RecurringRule", RecurringRuleSchema);
