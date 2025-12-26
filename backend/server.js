import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from 'path';
import { fileURLToPath } from 'url';

// load .env from backend folder reliably
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

// import routes after loading env so route modules can read env values at import time
const weather = (await import('./routes/weather.js')).default;
const favourites = (await import('./routes/favourites.js')).default;

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/weather", weather);
app.use("/api/favourites", favourites);

// serve frontend static files (optional)
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));
app.get('*', (req, res, next) => {
	// allow API routes to work
	if (req.path.startsWith('/api/')) return next();
	res.sendFile(path.join(frontendDir, 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
