const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const app = express();

// CORS (allow all for dev)
app.use(cors({
  origin: "*",
  credentials: true,
}));

app.use(express.json());

// MongoDB connection
require("./connection/connection");

console.log("Loading collaboration route...");
try {
  const collabRoute = require("./routes/collaboration");
  console.log("Collaboration route loaded successfully:", typeof collabRoute);
  app.use("/requests", collabRoute);
  console.log("Mounted /requests route");
} catch (err) {
  console.error("Failed to load /requests route:", err.message);
  console.error(err.stack);
}

// Routes
app.use("/user", require("./routes/user"));
app.use("/userDetails", require("./routes/userDetails"));
const requests= require("./routes/collaboration");
app.use("/requests", (req, res) => {
  res.json({ message: "Collaboration route working" });
});
app.use("/deal", require("./routes/deal"));
app.use("/calendars", require("./routes/calendar"));
app.use("/message", require("./routes/message"));
app.use("/documents", require("./routes/document"));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// Create HTTP server
const server = http.createServer(app);

// Attach Socket.io to HTTP server
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"],
  pingTimeout: 60000,
  pingInterval: 25000
});

// Attach io to app so routes can access it
app.set("io", io);

// Track active calls
const activeCalls = new Map();

// Socket connection - UPDATED WITH FULL CALL HANDLING
io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  socket.on("register", (userId) => {
    console.log("👤 Registered:", userId, "->", socket.id);
    socket.userId = userId;
    socket.join(userId); // join personal room
  });

  // Send message
  socket.on("sendMessage", async (data) => {
    const { senderId, receiverId, content, _id } = data;
    try {
      io.to(receiverId).emit("receiveMessage", {
        _id: _id || Date.now(),
        senderId,
        receiverId,
        content: content || data.message,
        message: content || data.message,
        createdAt: new Date()
      });
    } catch (err) {
      console.error("Message error:", err);
    }
  });

  // ✅ START CALL
  socket.on("startCall", (data) => {
    const { to, from, name } = data;
    console.log("📞 Call started from:", from, "to:", to);
    
    const callId = `call_${Date.now()}_${from}`;
    activeCalls.set(callId, { from, to, status: 'ringing', socketId: socket.id });
    
    io.to(to).emit("incomingCall", {
      callId,
      from,
      name,
      timestamp: Date.now()
    });
    
    socket.emit("callStarted", { callId, to });
  });

  // ✅ ANSWER CALL
  socket.on("answerCall", (data) => {
    const { to, from, callId } = data;
    console.log("✅ Call answered:", from, "to:", to);
    
    io.to(to).emit("callConnected", {
      from,
      callId,
      timestamp: Date.now()
    });
    
    if (callId) {
      activeCalls.set(callId, { ...activeCalls.get(callId), status: 'connected' });
    }
  });

  // ✅ REJECT CALL
  socket.on("rejectCall", (data) => {
    const { to, from, callId } = data;
    console.log("❌ Call rejected:", from, "to:", to);
    
    io.to(to).emit("callRejected", {
      from,
      callId,
      timestamp: Date.now()
    });
    
    if (callId) {
      activeCalls.delete(callId);
    }
  });

  // ✅ END CALL
  socket.on("endCall", (data) => {
    const { from, to, callId } = data;
    console.log("📴 Call ended by:", from);
    
    // Find and notify all participants
    if (callId && activeCalls.has(callId)) {
      const call = activeCalls.get(callId);
      io.to(call.to).emit("callEnded", { from, callId });
      io.to(call.from).emit("callEnded", { from, callId });
      activeCalls.delete(callId);
    } else {
      // Broadcast to all rooms of this user
      socket.broadcast.emit("callEnded", { from });
    }
  });

  // ✅ MARK MESSAGE AS READ
  socket.on("markMessageRead", (data) => {
    const { messageId, userId } = data;
    console.log("👁️ Message marked as read:", messageId, "by:", userId);
    
    socket.broadcast.emit("messageRead", {
      messageId,
      userId,
      timestamp: Date.now()
    });
  });

  // ✅ DISCONNECT
  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
    
    // Clean up any active calls from this user
    activeCalls.forEach((call, callId) => {
      if (call.socketId === socket.id || call.from === socket.userId || call.to === socket.userId) {
        io.to(call.to).emit("callEnded", { from: call.from, callId });
        io.to(call.from).emit("callEnded", { from: call.from, callId });
        activeCalls.delete(callId);
      }
    });
  });
});

// Listen on server
const PORT = process.env.PORT || 4009;
server.listen(PORT, () => {
  console.log(`🚀 Server + Socket.io running on port ${PORT}`);
});