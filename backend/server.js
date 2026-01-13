import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";
import { fileURLToPath } from "url";

// Load .env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

// Import routes
const weather = (await import("./routes/weather.js")).default;
const favourites = (await import("./routes/favourites.js")).default;
const auth = (await import("./routes/auth.js")).default;
const alerts = (await import("./routes/alerts.js")).default;

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/weather", weather);
app.use("/api/favourites", favourites);
app.use("/api/auth", auth);
app.use("/api/alerts", alerts);

// Serve frontend
const frontendDir = path.join(__dirname, "..", "frontend");
app.use(express.static(frontendDir));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(frontendDir, "index.html"));
});

// Start server ONLY after MongoDB connects
const PORT = process.env.PORT || 3001;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1); // STOP if Mongo fails
  });
