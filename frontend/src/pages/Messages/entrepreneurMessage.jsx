import React, { useContext, useEffect, useState, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { useCall } from "../../hooks/UseCall";
import {
  FaPhone,
  FaPhoneSlash,
  FaMicrophone,
  FaMicrophoneSlash,
} from "react-icons/fa";
import { ProjectContext } from "../../context/context";
import AudioCalling from "../../components/Audio-calling/audio-calling";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import Footer from "../../components/footer/footer";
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
    "bg-blue-500",
    "bg-green-500",
    "bg-red-500",
    "bg-yellow-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-indigo-500",
    "bg-teal-500",
  ];

  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
};

export default function EntrepreneurerMessage() {
  const {
    user: contextUser,
    allUserDetails = [],
    allRequests = [],
  } = useContext(ProjectContext);
  const navigate = useNavigate();

  const [isConnected, setIsConnected] = useState(false);
  const [selectedInvestor, setSelectedInvestor] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  // ✅ TRACK READ RECEIPTS
  const [readStatus, setReadStatus] = useState({});

  // ✅ TRACK UNREAD COUNTS PER CHAT
  const [unreadCounts, setUnreadCounts] = useState({});

  // ✅ TRACK LAST MESSAGE PER CHAT
  const [lastMessages, setLastMessages] = useState({});

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [isUserScrolled, setIsUserScrolled] = useState(false);

  // Get user from session storage as fallback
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

  console.log("EntrepreneurMessage - User:", user);

  // Redirect if no user
  useEffect(() => {
    if (!user || !user._id) {
      console.log("No user found, redirecting to login");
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
  } = useCall(socketRef, user);

  // Filter investors with accepted requests
  const investorsWithAcceptedRequests = allUserDetails.filter((details) => {
    // Check if this is an investor
    const role = details?.user?.role?.toLowerCase();
    const isInvestor = role === "investor";

    if (!isInvestor) return false;

    // Get investor ID
    const investorId = details.user?._id || details.userId || details._id;
    if (!investorId) return false;

    // Check for accepted requests
    const hasAcceptedRequest = allRequests.some((r) => {
      const senderId = r.sender?._id || r.sender;
      const receiverId = r.receiver?._id || r.receiver;

      return (
        ((senderId === user._id && receiverId === investorId) ||
          (receiverId === user._id && senderId === investorId)) &&
        r.status === "accepted"
      );
    });

    return hasAcceptedRequest;
  });

  // Debug info
  console.log("Entrepreneur Debug Info:", {
    user: user?._id,
    userRole: user?.role,
    investorsCount: investorsWithAcceptedRequests.length,
    allRequestsCount: allRequests.length,
    acceptedRequests: allRequests.filter((r) => r.status === "accepted").length,
  });

  // Check if messaging is allowed
  const canMessage = (investorId) => {
    if (!investorId || !allRequests.length) return false;

    return allRequests.some((r) => {
      const senderId = r.sender?._id || r.sender;
      const receiverId = r.receiver?._id || r.receiver;

      return (
        ((senderId === user._id && receiverId === investorId) ||
          (receiverId === user._id && senderId === investorId)) &&
        r.status === "accepted"
      );
    });
  };

  // ✅ Socket initialization - WITH READ RECEIPTS AND LAST MESSAGE
  useEffect(() => {
    if (!user?._id) return;

    console.log("🔌 Entrepreneur initializing socket...");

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
      console.log("✅ Entrepreneur connected:", newSocket.id);
      setIsConnected(true);
      newSocket.emit("register", user._id);
    });

    newSocket.on("registered", (data) => {
      console.log("✅ Entrepreneur registered:", data.userId);
    });

    // Setup call listeners
    setupSocketListeners();

    // ✅ Handle incoming messages - WITH READ RECEIPT
    newSocket.on("receiveMessage", (data) => {
      console.log("📨 Received message via socket:", data);

      if (selectedInvestor && user?._id) {
        const isFromSelectedInvestor = data.senderId === selectedInvestor.user?._id;
        const isToCurrentUser = data.receiverId === user._id || data.recieverId === user._id;
        const isFromCurrentUser = data.senderId === user._id;
        const isToSelectedInvestor = data.receiverId === selectedInvestor.user?._id || data.recieverId === selectedInvestor.user?._id;

        if ((isFromSelectedInvestor && isToCurrentUser) || (isFromCurrentUser && isToSelectedInvestor)) {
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

          // ✅ AUTO MARK AS READ when message is from other person
          if (isFromSelectedInvestor) {
            setTimeout(() => {
              markMessageAsRead(formattedMessage._id);
            }, 500);
          }
        }
      }

      // ✅ UPDATE LAST MESSAGE for this chat
      const senderId = data.senderId;
      const sender = investorsWithAcceptedRequests.find(
        (e) => e.user?._id === senderId || e._id === senderId
      );

      if (sender) {
        setLastMessages((prev) => ({
          ...prev,
          [senderId]: {
            message: data.content || data.message,
            timestamp: new Date(),
            senderId: data.senderId,
          },
        }));

        // ✅ INCREMENT UNREAD COUNT if not selected chat
        if (!selectedInvestor || selectedInvestor.user?._id !== senderId) {
          setUnreadCounts((prev) => ({
            ...prev,
            [senderId]: (prev[senderId] || 0) + 1,
          }));
        }
      }
    });

    // ✅ HANDLE MESSAGE READ EVENT
    newSocket.on("messageRead", (data) => {
      console.log("👁️ Message read:", data);

      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === data.messageId ? { ...msg, read: true } : msg
        )
      );

      setReadStatus((prev) => ({
        ...prev,
        [data.messageId]: true,
      }));
    });

    newSocket.on("connect_error", (error) => {
      console.error("❌ Connection error:", error.message);
      setIsConnected(false);
    });

    newSocket.on("disconnect", () => {
      console.log("📡 Disconnected");
      setIsConnected(false);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?._id, selectedInvestor]);

  // ✅ MARK MESSAGE AS READ
  const markMessageAsRead = (messageId) => {
    if (!messageId || !socketRef.current) return;

    socketRef.current.emit("markMessageRead", {
      messageId,
      userId: user._id,
    });
  };

  // ✅ FETCH MESSAGES - WITH READ RECEIPTS
  const fetchMessages = async () => {
    try {
      if (!selectedInvestor || !user?._id) return;

      console.log(
        "Fetching messages between:",
        user._id,
        "and",
        selectedInvestor.user._id
      );

      const response = await axios.get(
        `http://localhost:4009/message?senderId=${user._id}&recieverId=${selectedInvestor.user._id}`
      );

      // ✅ Add read status to messages
      const messagesWithReadStatus = response.data.map((msg) => ({
        ...msg,
        read: msg.read || false,
      }));

      setMessages(messagesWithReadStatus);

      // ✅ Mark all unread messages as read
      messagesWithReadStatus.forEach((msg) => {
        if (msg.senderId === selectedInvestor.user._id && !msg.read) {
          markMessageAsRead(msg._id);
        }
      });

      // ✅ CLEAR UNREAD COUNT for this chat
      setUnreadCounts((prev) => {
        const newCounts = { ...prev };
        delete newCounts[selectedInvestor.user._id];
        return newCounts;
      });

      // ✅ UPDATE LAST MESSAGE
      if (messagesWithReadStatus.length > 0) {
        const lastMsg = messagesWithReadStatus[messagesWithReadStatus.length - 1];
        setLastMessages((prev) => ({
          ...prev,
          [selectedInvestor.user._id]: {
            message: lastMsg.message,
            timestamp: lastMsg.createdAt,
            senderId: lastMsg.senderId,
          },
        }));
      }
    } catch (error) {
      console.error("❌ Error fetching messages:", error);

      if (error.response?.status === 404) {
        try {
          const response2 = await axios.get(
            `http://localhost:4009/messages?senderId=${user._id}&recieverId=${selectedInvestor.user._id}`
          );
          setMessages(response2.data);
        } catch (error2) {
          console.error("❌ Both endpoints failed:", error2);
        }
      }
    }
  };

  // ✅ SEND MESSAGE - WITH READ RECEIPT
  const sendMessage = async () => {
    if (
      !selectedInvestor ||
      !selectedInvestor.user?._id ||
      !input.trim() ||
      !user?._id
    ) {
      return;
    }

    if (!canMessage(selectedInvestor.user._id)) {
      alert("❌ You can only message after collaboration request is accepted.");
      return;
    }

    const msgData = {
      senderId: user._id,
      recieverId: selectedInvestor.user._id,
      message: input.trim(),
    };

    try {
      const response = await axios.post(
        "http://localhost:4009/message",
        msgData
      );
      console.log("✅ Message saved to DB:", response.data);

      if (socketRef.current) {
        socketRef.current.emit("sendMessage", {
          _id: response.data._id,
          senderId: user._id,
          receiverId: selectedInvestor.user._id,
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
        [selectedInvestor.user._id]: {
          message: input.trim(),
          timestamp: new Date(),
          senderId: user._id,
        },
      }));

      setInput("");
    } catch (error) {
      console.error("❌ Error sending message:", error);

      if (error.response?.status === 404) {
        try {
          const response2 = await axios.post(
            "http://localhost:4009/messages",
            msgData
          );

          if (socketRef.current) {
            socketRef.current.emit("sendMessage", {
              _id: response2.data._id,
              senderId: user._id,
              receiverId: selectedInvestor.user._id,
              content: input.trim(),
            });
          }

          const newMessage = {
            ...msgData,
            _id: response2.data._id,
            createdAt: new Date(),
            read: false,
          };

          setMessages((prev) => [...prev, newMessage]);

          setLastMessages((prev) => ({
            ...prev,
            [selectedInvestor.user._id]: {
              message: input.trim(),
              timestamp: new Date(),
              senderId: user._id,
            },
          }));

          setInput("");
        } catch (error2) {
          console.error("❌ Both POST endpoints failed:", error2);
        }
      }

      if (error.response?.status === 403) {
        alert(
          error.response.data.message ||
            "You can only message accepted connections."
        );
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleStartCall = (investor) => {
    if (!canMessage(investor.user?._id)) {
      alert("❌ You can only call after collaboration request is accepted.");
      return;
    }
    startCall(investor);
  };

  useEffect(() => {
    if (selectedInvestor && selectedInvestor.user?._id && user?._id) {
      fetchMessages();
    }
  }, [selectedInvestor, user]);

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

  // Scroll handler
  const handleScroll = () => {
    if (chatContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setIsUserScrolled(!isAtBottom);
    }
  };

  useEffect(() => {
    if (chatContainerRef.current && !isUserScrolled) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isUserScrolled]);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      {/* Audio Call Component */}
      <audio
        ref={remoteAudioRef}
        autoPlay
        playsInline
        style={{ display: "none" }}
      />
      <audio
        ref={localAudioRef}
        muted
        autoPlay
        playsInline
        style={{ display: "none" }}
      />

      {callStatus !== "idle" && (
        <AudioCalling
          callStatus={callStatus}
          callerName={
            selectedInvestor?.user?.name || incomingCall?.name || "Investor"
          }
          onEndCall={endCall}
          onToggleMute={toggleMute}
          onAnswerCall={answerCall}
          onRejectCall={rejectCall}
          isMuted={isMuted}
          callDuration={callDuration}
        />
      )}

      <div className="flex">
        <div className="w-1/4">
          <EntrepreneurSidebar />
        </div>

        <div className="w-3/4 p-6">
          <div className="bg-white rounded-xl shadow-lg overflow-hidden h-[calc(100vh-8rem)]">
            <div className="flex h-full">
              {/* ✅ Left sidebar - WITH LAST MESSAGE PREVIEW AND UNREAD COUNTS */}
              <div className="w-1/3 border-r border-gray-200 flex flex-col">
                <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-600">
                  <h2 className="text-xl font-bold text-white">Messages</h2>
                  <p className="text-blue-100 text-sm mt-1">
                    {isConnected ? "🟢 Online" : "🔴 Connecting..."}
                  </p>
                  <p className="text-blue-100 text-xs mt-1">
                    {investorsWithAcceptedRequests.length} connections
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {investorsWithAcceptedRequests.length === 0 ? (
                    <div className="p-6 text-center text-gray-500">
                      <p className="mb-2">No connections yet</p>
                      <p className="text-sm">
                        Connect with investors to start messaging
                      </p>
                    </div>
                  ) : (
                    investorsWithAcceptedRequests.map((investor) => {
                      const investorId = investor.user?._id;
                      const hasAcceptedRequest = canMessage(investorId);
                      const investorName = investor?.user?.name || "Investor";
                      const initials = getInitials(investorName);
                      const avatarColor = getAvatarColor(investorName);

                      // ✅ GET UNREAD COUNT for this chat
                      const unreadCount = unreadCounts[investorId] || 0;

                      // ✅ GET LAST MESSAGE for this chat
                      const lastMessage = lastMessages[investorId];
                      const isLastMessageFromMe = lastMessage?.senderId === user._id;

                      return (
                        <div
                          key={investor._id}
                          className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${
                            selectedInvestor?._id === investor._id
                              ? "bg-blue-50 border-l-4 border-l-blue-500"
                              : ""
                          }`}
                          onClick={() => {
                            setSelectedInvestor(investor);
                            // Clear unread count when selecting chat
                            setUnreadCounts((prev) => {
                              const newCounts = { ...prev };
                              delete newCounts[investorId];
                              return newCounts;
                            });
                          }}
                        >
                          <div className="flex items-center">
                            {/* Avatar with unread badge */}
                            <div className="relative">
                              <div
                                className={`w-12 h-12 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold`}
                              >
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
                                <h3 className="font-semibold text-gray-800">
                                  {investorName}
                                </h3>
                                {/* ✅ LAST MESSAGE TIME */}
                                {lastMessage && (
                                  <span className="text-xs text-gray-400">
                                    {formatLastMessageTime(lastMessage.timestamp)}
                                  </span>
                                )}
                              </div>

                              {/* ✅ LAST MESSAGE PREVIEW */}
                              <div className="flex justify-between items-center">
                                <p className="text-sm text-gray-500 truncate max-w-[160px]">
                                  {lastMessage ? (
                                    <>
                                      {isLastMessageFromMe && "You: "}
                                      {lastMessage.message}
                                    </>
                                  ) : (
                                    <span className="text-gray-400">
                                      No messages yet
                                    </span>
                                  )}
                                </p>
                              </div>

                              {hasAcceptedRequest ? (
                                <span className="inline-block px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full mt-1">
                                  Connected
                                </span>
                              ) : (
                                <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-800 text-xs rounded-full mt-1">
                                  Connect First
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

           {/* Chat area - beautiful bluish design */}
<div className="flex-1 flex flex-col h-full">
  {selectedInvestor ? (
    <>
      {/* Chat header - glass + gradient */}
      <div className="p-5 border-b border-blue-100 bg-white/90 backdrop-blur-md flex justify-between items-center shadow-sm flex-shrink-0">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-full ${getAvatarColor(selectedInvestor?.user?.name)} flex items-center justify-center text-white font-bold shadow-md`}
          >
            {getInitials(selectedInvestor?.user?.name)}
          </div>
          <div>
            <h3 className="font-bold text-xl text-gray-900">
              {selectedInvestor?.user?.name || "Investor"}
            </h3>
            <p className="text-sm text-gray-600 flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  callStatus === "connected" ? "bg-emerald-500 animate-pulse" :
                  callStatus === "calling" || callStatus === "ringing" ? "bg-amber-500" : "bg-gray-400"
                }`}
              />
              {callStatus === "idle" ? "Online" :
               callStatus === "connected" ? "In Call" :
               callStatus === "calling" ? "Calling..." : "Incoming call..."}
            </p>
          </div>
        </div>

        {/* Call controls */}
        <div className="flex items-center gap-4">
          {callStatus === "connected" && (
            <button
              onClick={toggleMute}
              className={`p-3 rounded-full transition-all ${
                isMuted ? "bg-rose-500 text-white" : "bg-gray-200 hover:bg-gray-300"
              }`}
            >
              {isMuted ? <FaMicrophoneSlash size={18} /> : <FaMicrophone size={18} />}
            </button>
          )}

          <button
            onClick={callStatus === "idle" ? () => handleStartCall(selectedInvestor) : endCall}
            disabled={callStatus === "ringing" || !canMessage(selectedInvestor.user._id)}
            className={`px-6 py-2.5 rounded-xl font-medium flex items-center gap-2 shadow-md transition-all ${
              !canMessage(selectedInvestor.user._id)
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : callStatus === "idle"
                ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700"
                : callStatus === "ringing"
                ? "bg-gray-300 text-gray-500"
                : "bg-gradient-to-r from-rose-500 to-red-600 text-white hover:from-rose-600 hover:to-red-700"
            }`}
          >
            {callStatus === "idle" ? (
              <>
                <FaPhone size={16} />
                Call
              </>
            ) : callStatus === "ringing" ? (
              <>
                <FaPhone size={16} />
                Incoming...
              </>
            ) : (
              <>
                <FaPhoneSlash size={16} />
                End
              </>
            )}
          </button>
        </div>
      </div>

      {/* Messages - main beautiful part */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-blue-50/30 via-white/50 to-indigo-50/20 scrollbar-thin scrollbar-thumb-blue-400 scrollbar-track-transparent"
      >
        {messages.length > 0 ? (
          messages.map((msg, i) => {
            const isSentByUser = msg.senderId === user._id;
            const senderName = isSentByUser ? user.name : selectedInvestor?.user?.name;
            const initials = getInitials(senderName);
            const avatarColor = getAvatarColor(senderName);

            return (
              <div
                key={i}
                className={`flex ${isSentByUser ? "justify-end" : "justify-start"} animate-fade-in`}
              >
                <div className={`flex items-end gap-3 max-w-[75%] ${isSentByUser ? "flex-row-reverse" : ""}`}>
                  {!isSentByUser && (
                    <div
                      className={`w-10 h-10 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold shadow-md flex-shrink-0`}
                    >
                      {initials}
                    </div>
                  )}

                  <div
                    className={`relative rounded-2xl px-5 py-3 shadow-md transition-all duration-200 hover:shadow-lg ${
                      isSentByUser
                        ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-br-none"
                        : "bg-white border border-blue-100 text-gray-800 rounded-bl-none"
                    }`}
                  >
                    <p className="break-words leading-relaxed text-[15px]">
                      {msg.message}
                    </p>

                    {/* Time + Read Receipt */}
                    <div className="flex items-center justify-end gap-2 mt-1.5 text-xs opacity-80">
                      <span>
                        {msg.createdAt
                          ? new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Just now"}
                      </span>

                      {isSentByUser && msg.read && (
                        <span className="text-blue-200 font-bold">✓✓</span>
                      )}
                    </div>
                  </div>

                  {isSentByUser && (
                    <div
                      className={`w-10 h-10 rounded-full ${avatarColor} flex items-center justify-center text-white font-bold shadow-md flex-shrink-0`}
                    >
                      {initials}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-500">
            <div className="text-8xl mb-6 opacity-70 animate-pulse">💬</div>
            <h3 className="text-2xl font-semibold text-gray-700 mb-3">
              No messages yet
            </h3>
            <p className="text-center text-gray-600 max-w-md">
              Start the conversation with{" "}
              <span className="font-medium text-blue-700">
                {selectedInvestor?.user?.name || "this investor"}
              </span>
            </p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - glass + gradient */}
      <div className="p-5 border-t border-blue-100 bg-white/90 backdrop-blur-md flex-shrink-0">
        <div className="flex items-center gap-4 max-w-4xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 p-4 border border-blue-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-white/70 backdrop-blur-sm transition-all text-gray-800 placeholder-gray-500 shadow-inner"
            disabled={callStatus !== "idle" || !canMessage(selectedInvestor?.user?._id)}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || callStatus !== "idle" || !canMessage(selectedInvestor?.user?._id)}
            className={`px-8 py-4 rounded-2xl font-medium transition-all shadow-md ${
              input.trim() && callStatus === "idle" && canMessage(selectedInvestor?.user?._id)
                ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }`}
          >
            Send
          </button>
        </div>
      </div>
    </>
  ) : (
    <div className="flex-1 flex flex-col items-center justify-center text-gray-600 bg-gradient-to-b from-blue-50/20 to-transparent">
      <div className="text-9xl mb-8 opacity-70">👥</div>
      <h2 className="text-4xl font-bold text-gray-800 mb-4">
        Select an Investor
      </h2>
      <p className="text-xl text-center max-w-lg mb-8 text-gray-600">
        {investorsWithAcceptedRequests.length === 0
          ? "Connect with investors to start messaging"
          : "Choose a connection from the list to begin chatting"}
      </p>

      {investorsWithAcceptedRequests.length === 0 && (
        <button
          onClick={() => navigate("/find-investors")}
          className="px-10 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-2xl hover:from-blue-600 hover:to-indigo-700 shadow-xl transition-all duration-300 font-medium text-lg transform hover:-translate-y-1"
        >
          Find Investors Now
        </button>
      )}
    </div>
  )}
</div>           </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}