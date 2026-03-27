const express = require("express");
const { validateMessage, Message } = require("../models/message");
const router = express.Router();

// POST - Send message
router.post("/", async (req, res) => {
    const result = validateMessage(req.body);
    if(result.error) return res.status(400).send(result.error.details[0].message);

    try {
        const message = new Message({
            senderId: req.body.senderId,
            recieverId: req.body.recieverId || req.body.receiverId, // Accept both
            message: req.body.message,
        });
        await message.save();
        res.status(200).send(message);
    } catch (error) {
        console.log(error)
        res.status(500).send(error);
    }
});

// GET - Get messages between two users
router.get("/", async (req, res) => {
    try {
        // Accept both spellings
        const { senderId, recieverId, receiverId } = req.query;
        
        // Use correct spelling first, fallback to misspelled
        const actualReceiverId = receiverId || recieverId;
        
        if (!senderId || !actualReceiverId) {
            return res.status(400).send("senderId and receiverId are required");
        }

        const messages = await Message.find({
            $or: [
                { senderId: senderId, recieverId: actualReceiverId },
                { senderId: actualReceiverId, recieverId: senderId }
            ]
        }).sort({ createdAt: 1 });

        res.status(200).send(messages);
    } catch (error) {
        console.error("Error fetching messages:", error);
        res.status(500).send(error.message);
    }
});


// In routes/message.js
router.get("/recent/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Get messages from last 24 hours
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const messages = await Message.find({
      $or: [
        { senderId: userId },
        { recieverId: userId }
      ],
      createdAt: { $gte: twentyFourHoursAgo }
    })
    .sort({ createdAt: -1 })
    .limit(20);
    
    res.status(200).send(messages);
  } catch (error) {// routes/message.js - Add this endpoint
router.get("/unread/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Get unread messages where current user is receiver
    const messages = await Message.find({
      recieverId: userId,
      isRead: { $ne: true } // Agar field exist karti hai
    }).populate('senderId', 'name email');
    
    // Agar isRead field nahi hai toh recent messages filter karo
    // const messages = await Message.find({
    //   recieverId: userId
    // }).sort({ createdAt: -1 }).limit(50);
    
    const formattedMessages = messages.map(msg => ({
      _id: msg._id,
      senderId: msg.senderId,
      senderName: msg.senderId?.name || 'User',
      message: msg.message,
      createdAt: msg.createdAt,
      isRead: msg.isRead || false
    }));
    
    res.json({
      count: formattedMessages.length,
      messages: formattedMessages
    });
    
  } catch (error) {
    console.error("Error fetching unread messages:", error);
    res.status(500).json({ count: 0, messages: [] });
  }
});
    console.error("Error fetching recent messages:", error);
    res.status(500).send(error.message);
  }
});




module.exports = router;