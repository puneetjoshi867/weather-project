import express from "express";
import fetch from "node-fetch";

const router = express.Router();

let API_KEY = process.env.WEATHER_API_KEY || process.env.OPENWEATHER_API_KEY || '';
// strip surrounding quotes when present
API_KEY = API_KEY.replace(/^"(.*)"$/, '$1');
console.log('weather proxy API key configured:', API_KEY ? 'yes' : 'no');

router.get("/", async (req, res) => {
  const city = req.query.city;
  if (!city) return res.status(400).json({ error: 'city query param required' });
  if (!API_KEY) return res.status(500).json({ error: 'weather API key not configured' });
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
  try {
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Weather fetch failed", detail: err.message });
  }
});

router.get('/coords', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'lat and lon query params required' });
  if (!API_KEY) return res.status(500).json({ error: 'weather API key not configured' });
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&units=metric&appid=${API_KEY}`;
  try {
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Weather fetch failed', detail: err.message });
  }
});

export default router;
