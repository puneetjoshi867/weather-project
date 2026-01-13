import mongoose from "mongoose";

const favouriteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  city: String,
}, { timestamps: true });

export default mongoose.model("Favourite", favouriteSchema);
