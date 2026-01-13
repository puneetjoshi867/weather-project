import express from "express";
import fetch from "node-fetch";
import WeatherCache from "../models/WeatherCache.js";

const router = express.Router();
// Accept either OPENWEATHER_API_KEY or WEATHER_API_KEY for backwards compatibility
const API_KEY = process.env.OPENWEATHER_API_KEY || process.env.WEATHER_API_KEY;
const TTL = 10 * 60 * 1000;

router.get("/", async (req, res) => {
  const { city } = req.query;
  if (!city) return res.status(400).json({ error: "City required" });

  const cached = await WeatherCache.findOne({ city }).sort({ fetchedAt: -1 });
  if (cached && Date.now() - cached.fetchedAt < TTL)
    return res.json({ cached: true, ...cached.data });

  const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;
  const data = await fetch(url).then(r => r.json());

  await WeatherCache.create({ city, data });
  res.json({ cached: false, ...data });
});

router.get("/coords", async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon)
    return res.status(400).json({ error: "Missing coordinates" });

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
  const data = await fetch(url).then(r => r.json());

  if (!data || data.cod !== 200)
    return res.status(404).json({ error: "Location not found" });

  res.json(data);
});

export default router;
