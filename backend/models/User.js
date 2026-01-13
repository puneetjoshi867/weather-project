import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String },
  email: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true },
  confirmed: { type: Boolean, default: false },
  confirmCode: { type: String },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
