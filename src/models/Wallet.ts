import mongoose, { Schema, type InferSchemaType } from "mongoose";

const WalletSchema = new Schema(
  {
    name: { type: String, required: true },
    currency: { type: String, default: "INR" },
    openingBalance: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

export type WalletT = InferSchemaType<typeof WalletSchema>;
export default mongoose.models.Wallet || mongoose.model("Wallet", WalletSchema);
