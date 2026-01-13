import mongoose from "mongoose";

const alertSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  city: String,
  condition: String,
  threshold: Number,
}, { timestamps: true });

export default mongoose.model("Alert", alertSchema);
