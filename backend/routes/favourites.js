import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Favourite from "../models/Favourite.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  res.json(await Favourite.find({ userId: req.user._id }));
});

router.post("/", requireAuth, async (req, res) => {
  await Favourite.create({ city: req.body.city, userId: req.user._id });
  res.json({ success: true });
});

router.delete("/:id", requireAuth, async (req, res) => {
  await Favourite.deleteOne({ _id: req.params.id, userId: req.user._id });
  res.json({ success: true });
});

export default router;
