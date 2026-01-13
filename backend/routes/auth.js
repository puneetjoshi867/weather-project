import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import sgMail from "@sendgrid/mail";
import User from "../models/User.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3001";

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

/* ================= SIGNUP ================= */
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: "Missing fields" });

  if (await User.findOne({ email }))
    return res.status(400).json({ error: "Email already exists" });

  const passwordHash = bcrypt.hashSync(password, 10);

  const user = await User.create({
    name,
    email,
    passwordHash,
    confirmed: false
  });

  // create verification token
  const verifyToken = jwt.sign(
    { userId: user._id },
    JWT_SECRET,
    { expiresIn: "24h" }
  );

  // Use the existing frontend confirmation page and add a plain-text fallback
  const verifyLink = `${FRONTEND_URL}/confirm.html?token=${verifyToken}`;

  // Attempt to send via SendGrid if configured. Capture any send error so
  // the response can indicate actual email delivery status and provide the
  // verification link when sending fails (useful for debugging / dev).
  let sendError = null;

  if (process.env.SENDGRID_API_KEY) {
    try {
      await sgMail.send({
        to: email,
        from: process.env.SENDGRID_FROM,
        subject: "Verify your email",
        text: `Welcome ${name || ""}\n\nPlease verify your email by visiting the following link:\n${verifyLink}\n\nThis link expires in 24 hours.`,
        html: `
          <h3>Welcome ${name || ""}</h3>
          <p>Please verify your email by clicking the link below:</p>
          <p><a href="${verifyLink}">Verify Email</a></p>
          <p>This link expires in 24 hours.</p>
        `
      });
      console.log("Verification email sent to:", email);
    } catch (err) {
      sendError = err.response?.body?.errors?.[0]?.message || err.message || 'SendGrid error';
      console.error("SendGrid error:", err.response?.body || err.message);
    }
  } else {
    // When SendGrid isn't configured in development, print the link to logs
    console.log('SendGrid not configured — verification link (for testing):', verifyLink);
    sendError = 'SendGrid not configured';
  }

  // If sending failed, return an error with the verification link so the user or
  // developer can still complete verification manually.
  if (sendError) {
    return res.status(502).json({ success: false, error: `Verification email failed to send: ${sendError}`, verifyLink });
  }

  res.json({ success: true, message: "Verification email sent" });
});

/* ================= VERIFY EMAIL ================= */
router.get("/verify-email", async (req, res) => {
  const { token } = req.query;

  if (!token)
    return res.status(400).json({ error: "Missing token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user)
      return res.status(404).json({ error: "User not found" });

    user.confirmed = true;
    await user.save();

    res.json({ success: true, message: "Email verified successfully" });

  } catch (err) {
    res.status(400).json({ error: "Invalid or expired token" });
  }
});

/* ================= LOGIN ================= */
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user || !bcrypt.compareSync(password, user.passwordHash))
    return res.status(400).json({ error: "Invalid credentials" });

  if (!user.confirmed)
    return res.status(403).json({ error: "Email not verified" });

  const token = jwt.sign(
    { userId: user._id },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.json({ token });
});

/* ================= LOGOUT ================= */
router.post('/logout', async (req, res) => {
  // Stateless JWT logout: client should remove token. For compatibility we accept the call and respond OK.
  res.json({ success: true, message: 'Logged out' });
});

export default router;
