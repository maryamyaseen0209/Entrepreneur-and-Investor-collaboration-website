const express = require("express");
const router = express.Router();
const { UserDetails, validateUserDetails } = require("../models/UserDetails");
const User = require("../models/User").User;

// ────────────────────────────────────────────────
// GET ALL user details (with basic user info populated)
router.get("/", async (req, res) => {
  try {
    const details = await UserDetails.find()
      .populate("user", "name email role")
      .lean();
    res.status(200).json(details);
  } catch (err) {
    console.error("GET /userDetails error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ────────────────────────────────────────────────
// GET details for ONE specific user by userId
router.get("/user/:userId", async (req, res) => {
  try {
    const detail = await UserDetails.findOne({ user: req.params.userId })
      .populate("user", "name email role")
      .lean();

    if (!detail) {
      return res.status(404).json({ message: "No details found for this user" });
    }

    res.status(200).json(detail);
  } catch (err) {
    console.error("GET /user/:userId error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ────────────────────────────────────────────────
// GET ALL ENTREPRENEURS + merged details
router.get("/entrepreneurs", async (req, res) => {
  try {
    const entrepreneurs = await User.find({ role: "Entrepreneur" })
      .select("name email role")
      .lean();

    const allDetails = await UserDetails.find().lean();

    const merged = entrepreneurs.map(user => {
      const detail = allDetails.find(d => d.user?.toString() === user._id?.toString()) || {};
      return {
        _id: user._id,
        name: user.name || "Unknown",
        email: user.email,
        role: user.role,
        details: {
          companyName: detail.companyName || "Unnamed Startup",
          interests: detail.interests || "",
          location: detail.location || "N/A",
          fund: detail.fund || "Not specified",
          overview: detail.overview || detail.about || "No pitch available",
          teamSize: detail.teamSize || "?"
        }
      };
    });

    res.status(200).json(merged);
  } catch (err) {
    console.error("GET /userDetails/entrepreneurs error:", err);
    res.status(500).json({ message: "Server error fetching entrepreneurs", error: err.message });
  }
});

// ────────────────────────────────────────────────
// GET ALL INVESTORS + merged details (tumhare liye naya)
router.get("/investors", async (req, res) => {
  try {
    const investors = await User.find({ role: "Investor" })
      .select("name email role")
      .lean();

    const allDetails = await UserDetails.find().lean();

    const merged = investors.map(user => {
      const detail = allDetails.find(d => d.user?.toString() === user._id?.toString()) || {};
      return {
        _id: user._id,
        name: user.name || "Unknown",
        email: user.email,
        role: user.role,
        details: {
          companyName: detail.companyName || "Unnamed Fund/Investor",
          interests: detail.interests || "",
          location: detail.location || "N/A",
          fund: detail.fund || "Not specified",
          overview: detail.overview || detail.about || "No bio available",
          teamSize: detail.teamSize || "?"
        }
      };
    });

    res.status(200).json(merged);
  } catch (err) {
    console.error("GET /userDetails/investors error:", err);
    res.status(500).json({ message: "Server error fetching investors", error: err.message });
  }
});

// ────────────────────────────────────────────────
// CREATE new user details
router.post("/", async (req, res) => {
  try {
    const { error } = validateUserDetails(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    const exists = await UserDetails.findOne({ user: req.body.user });
    if (exists) return res.status(400).json({ message: "Details already exist" });

    const newDetails = new UserDetails(req.body);
    await newDetails.save();

    res.status(201).json(newDetails);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ────────────────────────────────────────────────
// UPDATE by USER ID
router.put("/user/:userId", async (req, res) => {
  try {
    const { error } = validateUserDetails(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    const updated = await UserDetails.findOneAndUpdate(
      { user: req.params.userId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ message: "Details not found" });

    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ────────────────────────────────────────────────
// DELETE by details _id
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await UserDetails.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;