const express = require("express");
const router = express.Router();
const {
  CollaborationRequest,
  validateCollaborationReq,
} = require("../models/CollaborationRequest");


// Get all requests for a user (both sent and received)
router.get("/user/:userId", async (req, res) => {
  try {
    const requests = await CollaborationRequest.find({
      $or: [
        { sender: req.params.userId },
        { receiver: req.params.userId }
      ]
    })
    .populate("sender", "name email role")
    .populate("receiver", "name email role")
    .sort({ createdAt: -1 });
    
    res.json(requests);
  } catch (err) {
    console.error("GET /requests/user/:userId error:", err);
    res.status(500).json({ message: "Failed to fetch requests", error: err.message });
  }
});


// collaboration route mein POST /update karo:
// collaboration route mein POST / update karo:
router.post("/", async (req, res) => {
  try {
    const { error } = validateCollaborationReq(req.body);
    if (error) {
      return res.status(400).json({
        message: "Validation failed",
        details: error.details[0].message,
      });
    }

    const { sender, receiver, message } = req.body;

    // Check for ANY existing request (not just pending)
    const existingRequest = await CollaborationRequest.findOne({
      sender,
      receiver,
    });

    if (existingRequest) {
      if (existingRequest.status === "pending") {
        return res.status(400).json({ 
          message: "Request already pending",
          requestId: existingRequest._id // Send back ID for frontend
        });
      } else if (existingRequest.status === "rejected") {
        // Update rejected request to pending
        existingRequest.status = "pending";
        existingRequest.message = message || "Interested in collaboration";
        existingRequest.createdAt = new Date();
        await existingRequest.save();
        
        // Notify
        const io = req.app.get("io");
        if (io) {
          io.to(receiver.toString()).emit("newNotification", {
            type: "collaboration_request",
            from: sender,
            message: "sent you a collaboration request",
            requestId: existingRequest._id,
            timestamp: new Date(),
          });
        }
        
        return res.status(200).json(existingRequest);
      } else if (existingRequest.status === "accepted") {
        return res.status(400).json({ 
          message: "Request already accepted. You can now message them."
        });
      }
    }

    // Create new request
    const newRequest = new CollaborationRequest({
      sender,
      receiver,
      message: message || "Interested in collaboration",
    });

    await newRequest.save();

    // Socket notification
    const io = req.app.get("io");
    if (io) {
      io.to(receiver.toString()).emit("newNotification", {
        type: "collaboration_request",
        from: sender,
        message: "sent you a collaboration request",
        requestId: newRequest._id,
        timestamp: new Date(),
      });
    }

    res.status(201).json(newRequest);
  } catch (err) {
    console.error("POST /requests error:", err.stack);
    res.status(500).json({
      message: "Failed to send collaboration request",
      error: err.message,
    });
  }
});


// Add this to your collaboration route (routes/collaboration.js)
router.get("/accepted/:userId", async (req, res) => {
  console.log("📞 GET /requests/accepted called for user:", req.params.userId);
  
  try {
    const requests = await CollaborationRequest.find({
      $or: [
        { sender: req.params.userId },
        { receiver: req.params.userId }
      ],
      status: "accepted"
    })
    .populate("sender", "name email role")
    .populate("receiver", "name email role")
    .sort({ createdAt: -1 });
    
    console.log("✅ Found accepted requests:", requests.length);
    console.log("Accepted requests:", JSON.stringify(requests, null, 2));
    
    res.json(requests);
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ message: "Failed to fetch accepted requests", error: err.message });
  }
});


// GET - Pending requests for a user
router.get("/pending/:userId", async (req, res) => {
  try {
    const requests = await CollaborationRequest.find({
      receiver: req.params.userId,
      status: "pending",
    })
      .populate("sender", "name email")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    console.error("GET /requests/pending error:", err);
    res
      .status(500)
      .json({ message: "Failed to fetch requests", error: err.message });
  }
});

// PUT - Update request status (accept/reject)
// collaboration route mein PUT /:id endpoint - FIX THIS:
router.put("/:id", async (req, res) => {
  try {
    const { status } = req.body;

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid status. Use 'accepted' or 'rejected'"
      });
    }

    // Pehle request find karo
    const request = await CollaborationRequest.findById(req.params.id)
      .populate("sender", "name email");

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Phir update karo
    request.status = status;
    await request.save();

    // Ab io check karo (AFTER request is found)
    const io = req.app.get("io");
    
    // Socket notification bhejo agar accepted ho
    if (io && status === "accepted") {
      io.to(request.sender._id.toString()).emit("newNotification", {
        type: "request_accepted",
        from: request.receiver._id,
        message: "accepted your collaboration request. You can now message them.",
        requestId: request._id,
        timestamp: new Date(),
      });
    }

    res.json(request);
  } catch (err) {
    console.error("PUT /requests/:id error:", err);
    res.status(500).json({ message: err.message });
  }
});

// collaboration route mein:
router.get("/pending/:userId", async (req, res) => {
  console.log("📞 GET /requests/pending called for user:", req.params.userId);
  
  try {
    const requests = await CollaborationRequest.find({
      receiver: req.params.userId,
      status: "pending",
    })
    .populate("sender", "name email")
    .sort({ createdAt: -1 });
    
    console.log("✅ Found requests:", requests.length);
    console.log("Requests:", JSON.stringify(requests, null, 2));
    
    res.json(requests);
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ message: "Failed to fetch requests", error: err.message });
  }
});

// collaboration route mein:
router.delete("/:id", async (req, res) => {
  try {
    const request = await CollaborationRequest.findByIdAndDelete(req.params.id);
    
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }
    
    res.json({ message: "Request deleted successfully" });
  } catch (err) {
    console.error("DELETE /requests/:id error:", err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
