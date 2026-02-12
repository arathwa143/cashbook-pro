import mongoose, { Schema, type InferSchemaType } from "mongoose";

const CategorySchema = new Schema(
  {
    type: { type: String, enum: ["INCOME", "EXPENSE"], required: true },
    name: { type: String, required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

export type CategoryT = InferSchemaType<typeof CategorySchema>;
export default mongoose.models.Category || mongoose.model("Category", CategorySchema);
    