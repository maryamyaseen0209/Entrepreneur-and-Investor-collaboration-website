const express = require("express");

const router = express.Router();

const bcrypt = require("bcrypt");
const { User, validateUser } = require("../models/User");


router.post("/signup", async (req, res) => {
  try {
    console.log("→ POST /signup received!");
    const result = validateUser(req.body);

    if (result.error)
      return res.status(400).send(result.error.details[0].message);

    const exists = await User.findOne({ email: req.body.email });
    if (exists) return res.status(400).send("User already exists");

    const hashed = await bcrypt.hash(req.body.password, 10);

    const user = new User({
      name: req.body.name,
      email: req.body.email,
      password: hashed,
      role: req.body.role
    });

    user.save();
    res.status(200).send(user);
  } catch (e) {
    res.status(500).send(e.message);
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(400).send("No user");

    const ok = await bcrypt.compare(req.body.password, user.password);
    if (!ok) return res.status(400).send("No user");

    // const roleCheck = await User.findOne({role: req.body.role});
    // if (!roleCheck) return res.status(401).send("No user with this role");

    res.status(200).send({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    res.status(500).send(error.message);
  }
});

// routes/user.js
router.put("/:id", async (req, res) => {
  try {
    const { name, role } = req.body; // only allow these fields

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { name, role } },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    res.status(500).send(err);
  }
});

// routes/user.js
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).send( "User not found" );
    res.status(200).send(user);
  } catch (err) {
    res.status(500).send(err);
  }
});
module.exports= router;
