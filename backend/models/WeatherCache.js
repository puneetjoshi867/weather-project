import mongoose from "mongoose";

const weatherCacheSchema = new mongoose.Schema({
  city: String,
  lat: Number,
  lon: Number,
  data: Object,
  fetchedAt: { type: Date, default: Date.now }
});

export default mongoose.model("WeatherCache", weatherCacheSchema);
