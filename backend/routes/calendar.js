const express = require("express");
const { Calendar, validateCalendar } = require("../models/Calendar");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { error } = validateCalendar(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    const calendar = new Calendar(req.body);
    await calendar.save();

    res.send(calendar);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


router.get("/", async (req, res) => {
  try {
    const events = await Calendar.find();
    res.status(200).send(events);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


router.get("/:id", async (req, res) => {
  try {
    const event = await Calendar.findById({_id:req.params.id});
    if (!event) return res.status(404).send("Event not found");

    res.status(200).send(event);
  } catch (err) {
    res.status(500).send("Invalid ID");
  }
});



router.put("/:id", async (req, res) => {
  try {
    const result = validateCalendar(req.body);
    if (result.error) return res.status(400).send(error.details[0].message);

    const event = await Calendar.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!event) return res.status(404).send("Event not found");

    res.send(event);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const event = await Calendar.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).send("Event not found");

    res.status(200).send("Calendar event deleted successfully");
  } catch (err) {
    res.status(500).send("Invalid ID");
  }
});

module.exports = router;
