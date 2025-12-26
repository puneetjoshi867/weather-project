import express from "express";
import db from "../db.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json(db.prepare("SELECT * FROM favourites").all());
});

router.post("/", (req, res) => {
  db.prepare("INSERT INTO favourites (city) VALUES (?)")
    .run(req.body.city);
  res.json({ success: true });
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM favourites WHERE id=?")
    .run(req.params.id);
  res.json({ success: true });
});

export default router;
