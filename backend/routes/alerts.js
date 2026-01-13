import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Alert from "../models/Alert.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  res.json(await Alert.find({ userId: req.user._id }));
});

router.post("/", requireAuth, async (req, res) => {
  await Alert.create({ ...req.body, userId: req.user._id });
  res.json({ success: true });
});

router.delete("/:id", requireAuth, async (req, res) => {
  await Alert.deleteOne({ _id: req.params.id, userId: req.user._id });
  res.json({ success: true });
});

export default router;
