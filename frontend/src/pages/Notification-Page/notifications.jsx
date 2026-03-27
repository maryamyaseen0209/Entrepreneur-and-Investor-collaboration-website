import { useState, useEffect, useContext } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { Bell, MessageSquare, UserPlus, CheckCircle, XCircle, Trash2 } from "lucide-react";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import Footer from "../../components/footer/footer";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:4009";

export default function Notifications() {
  const { user: currentUser, allUserDetails = [] } = useContext(ProjectContext);
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Get sender name safely
  const getSenderName = (senderId, fallbackData = null) => {
    if (!senderId) return "Unknown";
    if (fallbackData?.sender?.name) return fallbackData.sender.name;

    const userDetail = allUserDetails.find(
      (detail) => detail.user?._id === senderId || detail._id === senderId
    );

    return userDetail?.user?.name || userDetail?.name || "User";
  };

  // Socket setup
  useEffect(() => {
    if (!currentUser?._id) return;

    const newSocket = io(API_BASE, {
      transports: ["polling", "websocket"],
      reconnection: true,
    });

    setSocket(newSocket);

    newSocket.on("connect", () => {
      console.log("✅ Notifications socket connected");
      newSocket.emit("register", currentUser._id);
    });

    // New request
    newSocket.on("newNotification", (data) => {
      const senderName = getSenderName(data.from || data.senderId, data);

      const notif = {
        type: data.type === "collaboration_request" ? "request" : data.type,
        from: senderName,
        fromId: data.from || data.senderId,
        message: data.message || `${senderName} sent you a collaboration request`,
        createdAt: new Date(),
        status: "unread",
        id: data.requestId || Date.now().toString(),
        data,
      };

      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    // New message
    newSocket.on("receiveMessage", (data) => {
      const senderName = getSenderName(data.senderId);

      const notif = {
        type: "message",
        from: senderName,
        fromId: data.senderId,
        message: data.content || "New message",
        createdAt: new Date(),
        status: "unread",
        id: `msg_${Date.now()}`,
        data,
        chatWith: data.senderId,
      };

      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    // Request accepted
    newSocket.on("request_accepted", (data) => {
      const senderName = getSenderName(data.from || data.senderId, data);

      const notif = {
        type: "request_accepted",
        from: senderName,
        fromId: data.from || data.senderId,
        message: data.message || `${senderName} accepted your request`,
        createdAt: new Date(),
        status: "unread",
        id: `accept_${Date.now()}`,
        data,
      };

      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    return () => newSocket.disconnect();
  }, [currentUser?._id, allUserDetails]);

  // Browser notification permission
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Fetch initial notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setLoading(true);

        const res = await axios.get(`${API_BASE}/requests/pending/${currentUser._id}`);

        const requestNotifs = res.data.map((req) => {
          const senderName = getSenderName(req.sender?._id || req.sender, req);
          return {
            type: "request",
            from: senderName,
            fromId: req.sender?._id || req.sender,
            message: req.message || `${senderName} wants to collaborate`,
            createdAt: req.createdAt,
            status: req.status,
            id: req._id,
            data: req,
          };
        });

        let messageNotifs = [];
        try {
          const msgRes = await axios.get(`${API_BASE}/message/recent/${currentUser._id}`);
          messageNotifs = msgRes.data.map((msg) => ({
            type: "message",
            from: getSenderName(msg.senderId),
            fromId: msg.senderId,
            message: msg.message || "New message",
            createdAt: msg.createdAt,
            status: msg.read ? "read" : "unread",
            id: `msg_${msg._id}`,
            chatWith: msg.senderId,
            data: msg,
          }));
        } catch (e) {
          console.log("Message fetch skipped:", e);
        }

        const all = [...requestNotifs, ...messageNotifs].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );

        setNotifications(all);
        setUnreadCount(all.filter((n) => n.status === "unread" || n.status === "pending").length);
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser?._id) fetchNotifications();
  }, [currentUser, allUserDetails]);

  const handleAccept = async (id, data) => {
    try {
      await axios.put(`${API_BASE}/requests/${id}`, { status: "accepted" });

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: "accepted" } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      if (socket && data?.sender?._id) {
        socket.emit("request_accepted", {
          from: currentUser._id,
          fromName: currentUser.name,
          to: data.sender._id,
          requestId: id,
          message: `${currentUser.name} accepted your request`,
        });
      }
    } catch (err) {
      alert("Failed to accept");
    }
  };

  const handleReject = async (id, data) => {
    try {
      await axios.put(`${API_BASE}/requests/${id}`, { status: "rejected" });

      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setUnreadCount((prev) => Math.max(0, prev - 1));

      if (socket && data?.sender?._id) {
        socket.emit("request_rejected", {
          from: currentUser._id,
          fromName: currentUser.name,
          to: data.sender._id,
          requestId: id,
          message: `${currentUser.name} declined your request`,
        });
      }
    } catch (err) {
      alert("Failed to reject");
    }
  };

  const handleMarkAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id && (n.status === "unread" || n.status === "pending")
          ? { ...n, status: "read" }
          : n
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, status: "read" })));
    setUnreadCount(0);
  };

  const handleNavigateToChat = (chatWithId) => {
    if (currentUser?.role?.toLowerCase() === "investor") {
      navigate("/investor-messages");
    } else {
      navigate("/entrepreneur-messages");
    }
  };

  const handleClearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  const getIcon = (type) => {
    switch (type) {
      case "request": return <UserPlus className="text-white" size={18} />;
      case "message": return <MessageSquare className="text-white" size={18} />;
      case "request_accepted": return <CheckCircle className="text-white" size={18} />;
      case "request_rejected": return <XCircle className="text-white" size={18} />;
      default: return <Bell className="text-white" size={18} />;
    }
  };

  const getColor = (type, status) => {
    if (status === "pending") return "border-l-4 border-l-amber-500 bg-amber-50/30";
    if (status === "accepted") return "border-l-4 border-l-emerald-500 bg-emerald-50/30";
    if (status === "rejected") return "border-l-4 border-l-rose-500 bg-rose-50/30";

    switch (type) {
      case "request": return "border-l-4 border-l-blue-500 bg-blue-50/20";
      case "message": return "border-l-4 border-l-indigo-500 bg-indigo-50/20";
      case "request_accepted": return "border-l-4 border-l-emerald-500 bg-emerald-50/20";
      default: return "border-l-4 border-l-gray-400 bg-gray-50/20";
    }
  };

  const getStatusBadge = (status) => {
    if (status === "pending") return <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-medium">Pending</span>;
    if (status === "accepted") return <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs rounded-full font-medium">Accepted</span>;
    if (status === "rejected") return <span className="px-2.5 py-1 bg-rose-100 text-rose-800 text-xs rounded-full font-medium">Rejected</span>;
    if (status === "unread") return <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">Unread</span>;
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <Navbar />
        <div className="flex">
          {currentUser?.role?.toLowerCase() === "entrepreneur" ? <EntrepreneurSidebar /> : <InvestorSidebar />}
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-14 w-14 border-t-4 border-blue-600 mx-auto mb-5"></div>
              <p className="text-lg text-gray-700 font-medium">Loading your notifications...</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Navbar />

      <div className="flex">
        {currentUser?.role?.toLowerCase() === "entrepreneur" ? <EntrepreneurSidebar /> : <InvestorSidebar />}

        <div className="flex-1 p-6 md:p-8 lg:p-10">
          <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="p-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                    <Bell className="text-white" size={28} />
                  </div>
                  {unreadCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-gradient-to-r from-rose-500 to-pink-600 text-white text-sm font-bold rounded-full h-8 w-8 flex items-center justify-center shadow-lg animate-pulse ring-2 ring-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </div>
                <div>
                  <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    Notifications
                  </h1>
                  <p className="text-gray-600 mt-1 text-lg">
                    {notifications.length} total • {unreadCount} unread
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 font-medium text-base"
                  >
                    <CheckCircle size={18} />
                    Mark All Read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 hover:shadow-md transition-all duration-300 flex items-center gap-2 font-medium text-base"
                  >
                    <Trash2 size={18} />
                    Clear All
                  </button>
                )}
              </div>
            </div>

            {/* Empty State */}
            {notifications.length === 0 ? (
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl p-12 text-center border border-white/50">
                <div className="w-24 h-24 mx-auto mb-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shadow-inner">
                  <Bell className="text-blue-600" size={48} />
                </div>
                <h2 className="text-3xl font-bold text-gray-800 mb-4">All Caught Up!</h2>
                <p className="text-lg text-gray-600 max-w-md mx-auto">
                  No new notifications yet. When someone sends a request or message, you'll see it here.
                </p>
              </div>
            ) : (
              <div className="space-y-5 max-h-[calc(100vh-220px)] overflow-y-auto scrollbar-thin scrollbar-thumb-blue-400 scrollbar-track-blue-50/50 pr-2">
                {notifications.map((notif) => {
                  const isUnread = notif.status === "unread" || notif.status === "pending";

                  return (
                    <div
                      key={notif.id}
                      className={`group bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg border overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${getColor(notif.type, notif.status)}`}
                    >
                      <div className="p-6">
                        <div className="flex items-start gap-5">
                          {/* Icon - now white */}
                          <div className={`p-4 rounded-xl shadow-md ${isUnread ? 'bg-gradient-to-br from-blue-500 to-indigo-600' : 'bg-gray-100'}`}>
                            {getIcon(notif.type)}
                          </div>

                          {/* Content */}
                          <div className="flex-1">
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <h3 className="font-bold text-xl text-gray-900 group-hover:text-blue-700 transition-colors">
                                  {notif.from}
                                </h3>
                                <p className="text-gray-700 mt-2 text-base leading-relaxed">
                                  {notif.message}
                                </p>
                                <p className="text-sm text-gray-500 mt-3 flex items-center gap-2">
                                  <span>{new Date(notif.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
                                  {getStatusBadge(notif.status)}
                                </p>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="mt-6 flex flex-wrap gap-3">
                              {notif.type === "request" && notif.status === "pending" && (
                                <>
                                  <button
                                    onClick={() => handleAccept(notif.id, notif.data)}
                                    className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:from-emerald-600 hover:to-teal-700 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 font-medium text-base"
                                  >
                                    <CheckCircle size={18} />
                                    Accept
                                  </button>
                                  <button
                                    onClick={() => handleReject(notif.id, notif.data)}
                                    className="px-6 py-3 bg-gradient-to-r from-rose-500 to-red-600 text-white rounded-xl hover:from-rose-600 hover:to-red-700 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 font-medium text-base"
                                  >
                                    <XCircle size={18} />
                                    Decline
                                  </button>
                                </>
                              )}

                              {notif.type === "message" && (
                                <button
                                  onClick={() => handleNavigateToChat(notif.fromId)}
                                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 font-medium text-base"
                                >
                                  <MessageSquare size={18} />
                                  Open Chat
                                </button>
                              )}

                              {notif.type === "request_accepted" && (
                                <button
                                  onClick={() => handleNavigateToChat(notif.fromId)}
                                  className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:from-emerald-600 hover:to-teal-700 shadow-md hover:shadow-lg transition-all duration-300 flex items-center gap-2 font-medium text-base"
                                >
                                  <MessageSquare size={18} />
                                  Start Chatting
                                </button>
                              )}

                              {isUnread && notif.status !== "pending" && (
                                <button
                                  onClick={() => handleMarkAsRead(notif.id)}
                                  className="px-5 py-2.5 bg-white/80 backdrop-blur-sm border border-gray-200 text-gray-700 rounded-xl hover:bg-white hover:shadow-md transition-all duration-300 flex items-center gap-2 text-sm font-medium"
                                >
                                  Mark as Read
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}