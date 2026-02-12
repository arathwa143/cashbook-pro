import mongoose, { Schema, type InferSchemaType } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["ADMIN", "MANAGER", "STAFF", "VIEWER"], default: "STAFF" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type UserT = InferSchemaType<typeof UserSchema>;
export default mongoose.models.User || mongoose.model("User", UserSchema);
