// components/NavBar/navBar.jsx (Simplified version without message unread)
import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  Bell,
  MessageSquare,
  LayoutDashboard,
  Calendar,
} from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { ProjectContext } from "../../context/context";
import { useSocket } from "../../context/SocketContext";
import axios from "axios";

const API_BASE = "http://localhost:4009";

export default function Navbar() {
  const { user: contextUser, handleLogout } = useContext(ProjectContext);
  const navigate = useNavigate();
  const socket = useSocket();                    
  const [notificationCount, setNotificationCount] = useState(0);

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
  const userId = user?.id || user?._id;

  // ✅ FETCH PENDING REQUESTS COUNT
  const fetchUnreadCount = async () => {
    if (!userId) return;
    
    try {
      const res = await axios.get(`${API_BASE}/requests/pending/${userId}`);
      const count = res.data?.length || 0;
      
      setNotificationCount(count);
      localStorage.setItem(`notification_count_${userId}`, count);
    } catch (err) {
      console.error("Error fetching pending requests:", err);
      
      // Fallback to localStorage
      const saved = localStorage.getItem(`notification_count_${userId}`);
      if (saved) setNotificationCount(parseInt(saved));
    }
  };

  // ✅ Initial load
  useEffect(() => {
    if (!userId) return;
    fetchUnreadCount();
  }, [userId]);

  // ✅ Socket listeners
  useEffect(() => {
    if (!socket || !userId) return;
    
    const handleNewRequest = (data) => {
      const isReceiver = 
        data?.receiver === userId || 
        data?.receiverId === userId || 
        data?.recieverId === userId || 
        data?.to === userId;
      
      if (isReceiver) {
        setNotificationCount(prev => {
          const newCount = prev + 1;
          localStorage.setItem(`notification_count_${userId}`, newCount);
          return newCount;
        });
      }
    };
    
    const handleRequestProcessed = (data) => {
      // Refresh count when request is accepted/rejected
      setTimeout(fetchUnreadCount, 500);
    };

    socket.on("newNotification", handleNewRequest);
    socket.on("newCollaborationRequest", handleNewRequest);
    socket.on("request_accepted", handleRequestProcessed);
    socket.on("request_rejected", handleRequestProcessed);
    
    return () => {
      socket.off("newNotification", handleNewRequest);
      socket.off("newCollaborationRequest", handleNewRequest);
      socket.off("request_accepted", handleRequestProcessed);
      socket.off("request_rejected", handleRequestProcessed);
    };
  }, [socket, userId]);

  // ✅ Clear count when visiting notifications page
  useEffect(() => {
    if (window.location.pathname === '/notifications') {
      setNotificationCount(0);
      localStorage.setItem(`notification_count_${userId}`, 0);
    }
  }, [window.location.pathname, userId]);

  const userName = user?.name || user?.username || "User";
  const avatarInitials = userName
    ? userName
        .trim()
        .split(" ")
        .map(word => word[0]?.toUpperCase() || "")
        .slice(0, 2)
        .join("")
    : "U";

  const isInvestor = () => user?.role?.toLowerCase() === "investor";

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
              B
            </div>
            <span className="text-xl font-semibold text-gray-900 hidden sm:block">
              Business Nexus
            </span>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="/calendar" className="text-gray-600 hover:text-indigo-600">
              <Calendar size={20} />
            </Link>

            <Link
              to={isInvestor() ? "/dashboard/investor" : "/dashboard/entrepreneur"}
              className="text-gray-600 hover:text-indigo-600"
            >
              <LayoutDashboard size={20} />
            </Link>

            <Link
              to={isInvestor() ? "/investor-messages" : "/entrepreneur-messages"}
              className="text-gray-600 hover:text-indigo-600"
            >
              <MessageSquare size={20} />
            </Link>

            {/* ✅ BELL ICON WITH UNREAD REQUESTS COUNT */}
            <Link
              to="/notifications"
              className="text-gray-600 hover:text-indigo-600 relative"
            >
              <div className="relative">
                <Bell size={20} />
                {notificationCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold min-w-[20px] h-5 px-1.5 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </div>
            </Link>

            {/* Profile */}
            <div
              onClick={() => navigate("/profile")}
              className="flex items-center gap-3 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-medium text-sm">
                {avatarInitials}
              </div>
              <span className="font-medium text-gray-800 hidden md:block">
                {userName}
              </span>
            </div>

            {/* Logout */}
            <button
              className="text-gray-600 hover:text-red-600"
              onClick={handleLogout}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}