import mongoose from "mongoose";

const weatherCacheSchema = new mongoose.Schema({
  city: { type: String, required: true, unique: true },
  data: { type: Object, required: true },
  fetchedAt: { type: Date, default: Date.now }
});

const WeatherCache = mongoose.model("WeatherCache", weatherCacheSchema);

export default WeatherCache;