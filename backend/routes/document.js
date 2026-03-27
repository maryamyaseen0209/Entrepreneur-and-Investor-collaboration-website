const express = require("express");
const multer = require("multer");
const { Document } = require("../models/Document"); // make sure path is correct!
const imagekit = require("../imageKit/imageKit");

const router = express.Router();
const upload = multer();

// POST /documents/upload - Upload document
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    // Safety checks
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    if (!req.body.userId) {
      return res.status(400).json({ message: "userId is required in form data" });
    }

    console.log("Uploading file:", req.file.originalname, "for user:", req.body.userId);

    // Upload to ImageKit
    const result = await imagekit.upload({
      file: req.file.buffer, // buffer directly (no need toString base64)
      fileName: req.file.originalname,
    });

    // Save to MongoDB
    const document = new Document({
      fileName: result.name,
      type: req.file.mimetype,
      size: req.file.size.toString(), // schema expects string
      url: result.url,
      user: req.body.userId, // required field
    });

    await document.save();

    res.status(201).json(document);
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ 
      message: "Upload failed", 
      error: error.message || "Unknown error" 
    });
  }
});

// GET /documents - Get all documents (optional ?userId=xxx)
router.get("/", async (req, res) => {
  try {
    const userId = req.query.userId;

    let query = userId ? { user: userId } : {};

    const documents = await Document.find(query)
      .populate("user", "name email") // safe - optional
      .sort({ date: -1 })
      .lean();

    res.status(200).json(documents);
  } catch (error) {
    console.error("GET /documents error:", error);
    res.status(500).json({ 
      message: "Failed to fetch documents", 
      error: error.message 
    });
  }
});

// DELETE /documents/:id
router.delete("/:id", async (req, res) => {
  try {
    const document = await Document.findByIdAndDelete(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    res.status(200).json({ 
      message: "Document deleted successfully",
      deleted: document 
    });
  } catch (error) {
    console.error("DELETE /documents/:id error:", error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;