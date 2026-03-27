import React, { useContext, useEffect, useState, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import {
  FaPhone,
  FaPhoneSlash,
  FaMicrophone,
  FaMicrophoneSlash,
} from "react-icons/fa";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import AudioCalling from "../../components/Audio-calling/audio-calling";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import Footer from "../../components/footer/footer";
import { useCall } from "../../hooks/UseCall";
import { useNavigate } from "react-router-dom";

// Function to get avatar initials
const getInitials = (name) => {
  if (!name) return "U";
  const names = name.split(" ");
  if (names.length === 1) return names[0].charAt(0).toUpperCase();
  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
};

// Function to get random background color based on name
const getAvatarColor = (name) => {
  if (!name) return "bg-blue-500";
  const colors = [
    "bg-blue-500", "bg-green-500", "bg-red-500", "bg-yellow-500",
    "bg-purple-500", "bg-pink-500", "bg-indigo-500", "bg-teal-500",
  ];
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
};

export default function InvestorMessage() {
  const {
    user: contextUser,
    allUserDetails = [],
    allRequests = [],
  } = useContext(ProjectContext);
  const [isConnected, setIsConnected] = useState(false);

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const navigate = useNavigate();

  // ✅ TRACK READ RECEIPTS
  const [readStatus, setReadStatus] = useState({});
  // ✅ TRACK UNREAD COUNTS PER CHAT
  const [unreadCounts, setUnreadCounts] = useState({});
  // ✅ TRACK LAST MESSAGE PER CHAT
  const [lastMessages, setLastMessages] = useState({});

  // Get user from session storage
  const getSessionUser = () => {
    try {
      const userStr = sessionStorage.getItem("user");
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  };

  const sessionUser = getSessionUser();
  const user = contextUser || sessionUser;

  console.log("InvestorMessage - User:", user);

  // Redirect if no user at all
  useEffect(() => {
    if (!user || !user._id) {
      console.log("No user found anywhere, redirecting to login");
      navigate("/login");
    }
  }, [user, navigate]);

  // Loading state
  if (!user || !user._id) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  const [selectedEntrepreneur, setSelectedEntrepreneur] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  // ✅ DEBUGGING - Check data
  useEffect(() => {
    console.log("===== INVESTOR MESSAGE DEBUG =====");
    console.log("Current User:", user?.name, "ID:", user?._id);
    console.log("All User Details:", allUserDetails);
    console.log("All Requests:", allRequests);
    
    // Log each user detail
    allUserDetails.forEach((details, index) => {
      console.log(`User ${index}:`, {
        name: details?.user?.name,
        role: details?.user?.role,
        id: details?.user?._id || details?._id,
        company: details?.companyName
      });
    });
    
    // Log each request
    allRequests.forEach((req, index) => {
      console.log(`Request ${index}:`, {
        sender: req.sender?._id || req.sender,
        receiver: req.receiver?._id || req.receiver,
        status: req.status
      });
    });
  }, [allUserDetails, allRequests, user]);

  // ✅ FIXED: Show ALL entrepreneurs (for testing)
  const entrepreneursWithAcceptedRequests = allUserDetails.filter((details) => {
    // Safety check
    if (!details?.user) {
      return false;
    }
    
    const role = details?.user?.role?.toLowerCase() || "";
    const isEntrepreneur = role === "entrepreneur" || role === "entrepreneurer";
    
    if (!isEntrepreneur) {
      console.log(`❌ ${details.user.name} is not entrepreneur (role: ${role})`);
      return false;
    }

    const entrepreneurId = details.user._id || details._id;
    if (!entrepreneurId) {
      console.log(`❌ ${details.user.name} has no ID`);
      return false;
    }

    // ✅ FOR TESTING: Show ALL entrepreneurs
    console.log(`✅ Showing ${details.user.name}`);
    return true;
  });

  console.log("Filtered Entrepreneurs:", entrepreneursWithAcceptedRequests);

  // Use call hook
  const {
    callStatus,
    incomingCall,
    isMuted,
    callDuration,
    remoteAudioRef,
    localAudioRef,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    setupSocketListeners,
  } = useCall(socketRef, user || {});

  // ✅ Socket initialization
  useEffect(() => {
    if (!user?._id) return;

    console.log("🔌 Investor initializing socket...");

    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    const newSocket = io("http://localhost:4009", {
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = newSocket;

    newSocket.on("connect", () => {
      console.log("✅ Investor connected:", newSocket.id);
      setIsConnected(true);
      newSocket.emit("register", user._id);
    });

    newSocket.on("registered", (data) => {
      console.log("✅ Investor registered:", data.userId);
    });

    // Setup call listeners
    setupSocketListeners();

    // ✅ Handle incoming messages
    newSocket.on("receiveMessage", (data) => {
      console.log("📨 Received message via socket:", data);

      if (selectedEntrepreneur && user?._id) {
        const isFromSelectedEntrepreneur =
          data.senderId === selectedEntrepreneur.user?._id;
        const isToCurrentUser =
          data.receiverId === user._id || data.recieverId === user._id;

        if (isFromSelectedEntrepreneur && isToCurrentUser) {
          const formattedMessage = {
            _id: data._id || Date.now(),
            senderId: data.senderId,
            receiverId: data.receiverId || data.recieverId,
            message: data.content || data.message,
            createdAt: new Date(),
            read: false,
          };

          console.log("✅ Adding message to chat:", formattedMessage);
          setMessages((prev) => [...prev, formattedMessage]);

          // ✅ AUTO MARK AS READ
          setTimeout(() => {
            markMessageAsRead(formattedMessage._id);
          }, 500);
        }
      }

      // ✅ UPDATE LAST MESSAGE
      const senderId = data.senderId;
      const sender = entrepreneursWithAcceptedRequests.find(
        (e) => e.user?._id === senderId || e._id === senderId,
      );

      if (sender) {
        setLastMessages((prev) => ({
          ...prev,
          [senderId]: {
            message: data.content || data.message,
            timestamp: new Date(),
            senderId: data.senderId,
            messageId: data._id
          },
        }));

        // ✅ INCREMENT UNREAD COUNT
        if (
          !selectedEntrepreneur ||
          selectedEntrepreneur.user?._id !== senderId
        ) {
          setUnreadCounts((prev) => ({
            ...prev,
            [senderId]: (prev[senderId] || 0) + 1,
          }));
        }
      }
    });

    // ✅ HANDLE MESSAGE READ
    newSocket.on("messageRead", (data) => {
      console.log("👁️ Message read:", data);

      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === data.messageId ? { ...msg, read: true } : msg,
        ),
      );

      setReadStatus((prev) => ({
        ...prev,
        [data.messageId]: true,
      }));
    });

    newSocket.on("connect_error", (error) => {
      console.error("❌ Investor connection error:", error);
      setIsConnected(false);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?._id, selectedEntrepreneur]);

  // ✅ MARK MESSAGE AS READ
  const markMessageAsRead = (messageId) => {
    if (!messageId || !socketRef.current) return;
    socketRef.current.emit("markMessageRead", {
      messageId,
      userId: user._id,
    });
  };

  // ✅ FETCH MESSAGES
  const fetchMessages = async () => {
    try {
      if (!selectedEntrepreneur || !user?._id) return;

      console.log(
        "Fetching messages between:",
        user._id,
        "and",
        selectedEntrepreneur.user._id,
      );

      const response = await axios.get(
        `http://localhost:4009/message?senderId=${user._id}&recieverId=${selectedEntrepreneur.user._id}`,
      );

      const messagesWithReadStatus = response.data.map((msg) => ({
        ...msg,
        read: msg.read || false,
      }));

      setMessages(messagesWithReadStatus);

      // ✅ Mark unread messages as read
      messagesWithReadStatus.forEach((msg) => {
        if (msg.senderId === selectedEntrepreneur.user._id && !msg.read) {
          markMessageAsRead(msg._id);
        }
      });

      // ✅ CLEAR UNREAD COUNT
      setUnreadCounts((prev) => {
        const newCounts = { ...prev };
        delete newCounts[selectedEntrepreneur.user._id];
        return newCounts;
      });

      // ✅ UPDATE LAST MESSAGE
      if (messagesWithReadStatus.length > 0) {
        const lastMsg = messagesWithReadStatus[messagesWithReadStatus.length - 1];
        setLastMessages((prev) => ({
          ...prev,
          [selectedEntrepreneur.user._id]: {
            message: lastMsg.message,
            timestamp: lastMsg.createdAt,
            senderId: lastMsg.senderId,
            messageId: lastMsg._id
          },
        }));
      }
    } catch (error) {
      console.error("❌ Error fetching messages:", error);
    }
  };

  useEffect(() => {
    if (selectedEntrepreneur && selectedEntrepreneur.user?._id && user?._id) {
      fetchMessages();
    }
  }, [selectedEntrepreneur, user]);

  // ✅ SEND MESSAGE
  const sendMessage = async () => {
    if (
      !selectedEntrepreneur ||
      !selectedEntrepreneur.user?._id ||
      !input.trim() ||
      !user?._id
    ) {
      return;
    }

    // ✅ TEMPORARY: Allow all messages for testing
    // if (!canMessage(selectedEntrepreneur.user._id)) {
    //   alert("❌ You can only message after collaboration request is accepted.");
    //   return;
    // }

    const msgData = {
      senderId: user._id,
      recieverId: selectedEntrepreneur.user._id,
      message: input.trim(),
    };

    try {
      const response = await axios.post("http://localhost:4009/message", msgData);

      if (socketRef.current) {
        socketRef.current.emit("sendMessage", {
          _id: response.data._id,
          senderId: user._id,
          receiverId: selectedEntrepreneur.user._id,
          content: input.trim(),
        });
      }

      const newMessage = {
        ...msgData,
        _id: response.data._id,
        createdAt: new Date(),
        read: false,
      };

      setMessages((prev) => [...prev, newMessage]);

      // ✅ UPDATE LAST MESSAGE
      setLastMessages((prev) => ({
        ...prev,
        [selectedEntrepreneur.user._id]: {
          message: input.trim(),
          timestamp: new Date(),
          senderId: user._id,
          messageId: response.data._id
        },
      }));

      setInput("");
    } catch (error) {
      console.error("❌ Error sending message:", error);
    }
  };

  // ✅ TEMPORARY: Allow all messages
  const canMessage = (entrepreneurId) => {
    return true; // ← TEMPORARY: allow all
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleStartCall = (entrepreneur) => {
    // if (!canMessage(entrepreneur.user?._id)) {
    //   alert("❌ You can only call after collaboration request is accepted.");
    //   return;
    // }
    startCall(entrepreneur);
  };

  // ✅ Format last message time
  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    if (diff < 60 * 1000) return "Just now";
    if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))}m`;
    if (diff < 24 * 60 * 60 * 1000)
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    if (diff < 7 * 24 * 60 * 60 * 1000)
      return date.toLocaleDateString([], { weekday: "short" });
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const [isUserScrolled, setIsUserScrolled] = useState(false);
  const chatContainerRef = useRef(null);

  // Scroll handler
  const handleScroll = () => {
    if (chatContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setIsUserScrolled(!isAtBottom);
    }
  };

  // Auto scroll
  useEffect(() => {
    if (chatContainerRef.current && !isUserScrolled) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isUserScrolled]);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar />

      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: "none" }} />
      <audio ref={localAudioRef} muted autoPlay playsInline style={{ display: "none" }} />

      {callStatus !== "idle" && (
        <AudioCalling
          callStatus={callStatus}
          callerName={
            selectedEntrepreneur?.user?.name ||
            incomingCall?.name ||
            "Entrepreneur"
          }
          onEndCall={endCall}
          onToggleMute={toggleMute}
          onAnswerCall={answerCall}
          onRejectCall={rejectCall}
          isMuted={isMuted}
          callDuration={callDuration}
        />
      )}

      <div className="flex-1 flex min-h-0">
        <div className="w-1/4 h-full overflow-y-auto">
          <InvestorSidebar />
        </div>

        <div className="flex-1 p-6 overflow-hidden">
          <div className="bg-white rounded-xl shadow-lg h-full flex flex-col overflow-hidden">
            <div className="flex flex-1 min-h-0 overflow-hidden">
              
              {/* ✅ Left sidebar - ALL entrepreneurs will show here */}
              <div className="w-1/3 border-r border-gray-200 flex flex-col h-full overflow-hidden">
                <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-600 flex-shrink-0">
                  <h2 className="text-xl font-bold text-white">Messages</h2>
                  <p className="text-blue-100 text-sm mt-1">
                    {isConnected ? "🟢 Online" : "🔴 Connecting..."}
                  </p>
                  <p className="text-blue-100 text-xs mt-1">
                    {entrepreneursWithAcceptedRequests.length} connections
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {entrepreneursWithAcceptedRequests.length === 0 ? (
                    <div className="p-6 text-center text-gray-500">
                      <p className="mb-2 font-medium">No connections yet</p>
                      <p className="text-sm">
                        Connect with entrepreneurs to start messaging
                      </p>
                      <button 
                        onClick={() => navigate('/find-startups')}
                        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                      >
                        Find Entrepreneurs
                      </button>
                    </div>
                  ) : (
                    entrepreneursWithAcceptedRequests.map((entrepreneur) => {
                      const entrepreneurId = entrepreneur.user?._id;
                      const hasAcceptedRequest = true; // ← TEMPORARY: all are connected
                      const entrepreneurName = entrepreneur?.user?.name || "Entrepreneur";
                      const initials = getInitials(entrepreneurName);
                      const avatarColor = getAvatarColor(entrepreneurName);
                      const unreadCount = unreadCounts[entrepreneurId] || 0;
                      const lastMessage = lastMessages[entrepreneurId];
                      const isLastMessageFromMe = lastMessage?.senderId === user._id;

                      return (
                        <div
                          key={entrepreneur._id}
                          className={`p-4 border-b hover:bg-gray-50 cursor-pointer transition-all ${
                            selectedEntrepreneur?._id === entrepreneur._id
                              ? "bg-blue-50 border-l-4 border-l-blue-500"
                              : ""
                          }`}
                          onClick={() => {
                            setSelectedEntrepreneur(entrepreneur);
                            setUnreadCounts((prev) => {
                              const newCounts = { ...prev };
                              delete newCounts[entrepreneurId];
                              return newCounts;
                            });
                          }}
                        >
                          <div className="flex items-center">
                            <div className="relative">
                              <div className={`w-12 h-12 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold`}>
                                {initials}
                              </div>
                              {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center">
                                  {unreadCount > 9 ? "9+" : unreadCount}
                                </span>
                              )}
                            </div>

                            <div className="ml-3 flex-1">
                              <div className="flex justify-between items-start">
                                <h3 className="font-semibold text-gray-800">{entrepreneurName}</h3>
                                {lastMessage && (
                                  <span className="text-xs text-gray-400">
                                    {formatLastMessageTime(lastMessage.timestamp)}
                                  </span>
                                )}
                              </div>

                              <div className="flex justify-between items-center">
                                <p className="text-sm text-gray-500 truncate max-w-[160px]">
                                  {lastMessage ? (
                                    <>
                                      {isLastMessageFromMe && "You: "}
                                      {lastMessage.message}
                                    </>
                                  ) : (
                                    <span className="text-gray-400">No messages yet</span>
                                  )}
                                </p>
                              </div>

                              {hasAcceptedRequest ? (
                                <span className="inline-block px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full mt-1">
                                  Connected
                                </span>
                              ) : (
                                <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-800 text-xs rounded-full mt-1">
                                  Request Sent
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Chat area */}
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                {selectedEntrepreneur ? (
                  <>
                    {/* Chat header */}
                    <div className="p-4 border-b bg-white flex justify-between items-center flex-shrink-0">
                      <div className="flex items-center">
                        <div
                          className={`w-12 h-12 rounded-full ${getAvatarColor(
                            selectedEntrepreneur?.user?.name
                          )} flex items-center justify-center text-white font-bold text-lg`}
                        >
                          {getInitials(selectedEntrepreneur?.user?.name)}
                        </div>
                        <div className="ml-3">
                          <h3 className="font-bold text-gray-800">
                            {selectedEntrepreneur?.user?.name || "Entrepreneur"}
                          </h3>
                          <p className="text-sm text-gray-500">Online</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleStartCall(selectedEntrepreneur)}
                        disabled={false} // ← TEMPORARY: enable call
                        className={`px-5 py-2.5 rounded-lg flex items-center bg-blue-500 hover:bg-blue-600 text-white`}
                      >
                        <FaPhone className="mr-2" />
                        Call
                      </button>
                    </div>

                    {/* Messages */}
                    <div
                      ref={chatContainerRef}
                      onScroll={handleScroll}
                      className="flex-1 overflow-y-auto p-6 bg-gray-50"
                    >
                      {messages.length > 0 ? (
                        messages.map((msg, i) => {
                          const isSentByUser = msg.senderId === user._id;
                          const senderName = isSentByUser
                            ? user.name
                            : selectedEntrepreneur?.user?.name;
                          const initials = getInitials(senderName);
                          const avatarColor = getAvatarColor(senderName);

                          return (
                            <div key={i} className={`mb-4 ${isSentByUser ? "text-right" : "text-left"}`}>
                              <div className={`flex items-end ${isSentByUser ? "flex-row-reverse" : ""}`}>
                                {!isSentByUser && (
                                  <div className={`w-8 h-8 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold text-sm mr-2 flex-shrink-0`}>
                                    {initials}
                                  </div>
                                )}

                                <div className={`relative inline-block max-w-md rounded-2xl px-5 py-3 ${
                                  isSentByUser
                                    ? "bg-blue-500 text-white"
                                    : "bg-white text-gray-800 border"
                                }`}>
                                  <p className="break-words text-sm pr-6">{msg.message}</p>
                                  {isSentByUser && (
                                    <span className="absolute bottom-1 right-2 text-[11px] text-white/70">
                                      {msg.read ? "✓✓" : "✓"}
                                    </span>
                                  )}
                                </div>

                                {isSentByUser && (
                                  <div className={`w-8 h-8 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold text-sm ml-2 flex-shrink-0`}>
                                    {initials}
                                  </div>
                                )}
                              </div>
                              <div className={`text-[11px] text-gray-400 mt-1 ${isSentByUser ? "text-right" : "text-left"}`}>
                                {msg.createdAt
                                  ? new Date(msg.createdAt).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : "Just now"}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400">
                          <div className="text-7xl mb-6">💬</div>
                          <p className="text-2xl font-light mb-2">No messages yet</p>
                          <p className="text-gray-500">
                            Send your first message to {selectedEntrepreneur?.user?.name}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Input */}
                    <div className="p-4 border-t bg-white flex-shrink-0">
                      <div className="flex items-center space-x-3">
                        <input
                          type="text"
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          onKeyPress={handleKeyPress}
                          placeholder="Type your message..."
                          className="flex-1 p-4 border rounded-xl focus:outline-none bg-white focus:ring-2 focus:ring-blue-500"
                          disabled={false} // ← TEMPORARY: enable input
                        />
                        <button
                          onClick={sendMessage}
                          disabled={!input.trim()}
                          className={`px-8 py-4 rounded-xl font-medium ${
                            input.trim()
                              ? "bg-blue-500 hover:bg-blue-600 text-white"
                              : "bg-gray-200 text-gray-400 cursor-not-allowed"
                          }`}
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center">
                    <div className="text-8xl mb-8">💬</div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">
                      Select a chat
                    </h3>
                    <p className="text-gray-500">
                      Choose an entrepreneur to start messaging
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}