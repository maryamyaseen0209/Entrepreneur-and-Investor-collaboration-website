const express = require("express");
const { Deals, validateDeal } = require("../models/Deal");

const router = express.Router();


router.post("/", async (req, res) => {
  try {
    const response = validateDeal(req.body);
    if (response.error) return res.status(400).send(error.details[0].message);

    const deal = new Deals(req.body);
    await deal.save();

    res.status(200).send(deal);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


router.get("/", async (req, res) => {
  try {
    const deals = await Deals.find();
    res.status(200).send(deals);
  } catch (err) {
    res.status(500).send(err.message);
  }
});



router.get("/:id", async (req, res) => {
  try {
    const deal = await Deals.findById(req.params.id);
    if (!deal) return res.status(404).send("Deal not found");

    res.status(200).send(deal);
  } catch (err) {
    res.status(500).send("Invalid ID");
  }
});


router.put("/:id", async (req, res) => {
  try {
    const response = validateDeal(req.body);
    if (response.error) return res.status(400).send(error.details[0].message);

    const deal = await Deals.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!deal) return res.status(404).send("Deal not found");

    res.status(200).send(deal);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const deal = await Deals.findByIdAndDelete(req.params.id);
    if (!deal) return res.status(404).send("Deal not found");

    res.status(200).send("Deal deleted successfully");
  } catch (err) {
    res.status(500).send("Invalid ID");
  }
});

module.exports = router;
