const express = require("express");
const router = express.Router();
const { admin, db } = require("../firebaseAdmin");

// ─── POST /api/auth/register ─────────────────────────────────────────────────
// Creates a Firebase Auth user + a Firestore user profile doc.
// The client then signs in via Firebase Client SDK to obtain an ID token.
router.post("/register", async (req, res) => {
  const { name, email, password, phone } = req.body;

  try {
    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: "All fields are required." });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }

    // Create the user in Firebase Auth
    let firebaseUser;
    try {
      firebaseUser = await admin.auth().createUser({
        email: email.toLowerCase(),
        password,
        displayName: name,
      });
    } catch (err) {
      if (err.code === "auth/email-already-exists") {
        return res
          .status(400)
          .json({ message: "An account with this email already exists." });
      }
      if (err.code === "auth/invalid-email") {
        return res
          .status(400)
          .json({ message: "Please enter a valid email address." });
      }
      throw err;
    }

    // Store extra profile data (name, phone) in Firestore
    await db.collection("users").doc(firebaseUser.uid).set({
      name: name.trim(),
      email: email.toLowerCase(),
      phone: phone.trim(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(201).json({
      message: "Account created successfully.",
      user: {
        id: firebaseUser.uid,
        name: name.trim(),
        email: email.toLowerCase(),
        phone: phone.trim(),
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error during registration." });
  }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
// Login is handled entirely on the client via Firebase Client SDK.
// This endpoint fetches the Firestore profile for a verified user.
// The client must send a valid Firebase ID token in the Authorization header.
router.post("/login", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided." });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = await admin.auth().verifyIdToken(token);

    const userDoc = await db.collection("users").doc(decoded.uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ message: "User profile not found." });
    }

    const userData = userDoc.data();
    res.json({
      user: {
        id: decoded.uid,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
      },
    });
  } catch (err) {
    console.error("Login profile fetch error:", err);
    res.status(401).json({ message: "Invalid or expired token." });
  }
});

// ─── GET /api/auth/profile ────────────────────────────────────────────────────
// Fetch current user's profile (requires valid Firebase ID token)
router.get("/profile", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided." });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = await admin.auth().verifyIdToken(token);

    const userDoc = await db.collection("users").doc(decoded.uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ message: "User profile not found." });
    }

    const userData = userDoc.data();
    res.json({
      user: {
        id: decoded.uid,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
      },
    });
  } catch (err) {
    console.error("Profile error:", err);
    res.status(401).json({ message: "Invalid or expired token." });
  }
});

module.exports = router;
