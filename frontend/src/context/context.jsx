import React, { createContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export const ProjectContext = createContext();

const API_BASE = "http://localhost:4009";

export function ContextProvider({ children }) {
  const navigate = useNavigate();

  const [allUsers, setAllUsers] = useState([]);
  const [entrepreneurs, setEntrepreneurs] = useState([]);
  const [events, setEvents] = useState([]);
  const [allDocuments, setAllDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isLogin, setIsLogin] = useState(false);
  const [user, setUser] = useState(null);
  const [allRequests, setRequests] = useState([]);
  const [allUserDetails, setAllUserDetails] = useState([]); // ✅ ADD THIS LINE

  // ✅ Load user from SESSION storage on mount
  // context.jsx mein ye useEffect update karo:
useEffect(() => {
  const loadUserFromSession = () => {
    const storedUser = sessionStorage.getItem("user");
    console.log("🔄 Checking sessionStorage for user:", storedUser);
    
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        console.log("✅ User parsed from sessionStorage:", parsed);
        console.log("User ID:", parsed._id);
        console.log("User Role:", parsed.role);
        
        setUser(parsed);
        setIsLogin(true);
        
        // Also check if routes need redirect
        const currentPath = window.location.pathname;
        console.log("Current path:", currentPath);
        
        // If on login page but logged in, redirect based on role
        if (currentPath === "/" || currentPath === "/login") {
          if (parsed.role === "entrepreneur" || parsed.role === "Entrepreneur") {
            navigate("/dashboard/entrepreneur");
          } else if (parsed.role === "investor" || parsed.role === "Investor") {
            navigate("/dashboard/investor");
          }
        }
        
      } catch (error) {
        console.error("❌ Error parsing user:", error);
        sessionStorage.removeItem("user");
      }
    } else {
      console.log("⚠️ No user found in sessionStorage");
      
      // If on protected route without user, redirect to login
      const protectedRoutes = [
        '/dashboard',
        '/dashboard/entrepreneur', 
        '/dashboard/investor',
        '/investor-messages',
        '/entrepreneur-messages'
      ];
      
      const currentPath = window.location.pathname;
      if (protectedRoutes.some(route => currentPath.startsWith(route))) {
        console.log("Protected route without user, redirecting to login");
        navigate("/login");
      }
    }
  };

  loadUserFromSession();
}, [navigate]); // ✅ Add navigate to dependencies

// context.jsx mein add karo:
// Listen for page refresh/reload
useEffect(() => {
  const handleBeforeUnload = () => {
    // Save user state to sessionStorage before page unloads
    if (user) {
      sessionStorage.setItem("user", JSON.stringify(user));
    }
  };

  window.addEventListener("beforeunload", handleBeforeUnload);
  
  return () => {
    window.removeEventListener("beforeunload", handleBeforeUnload);
  };
}, [user]);

  // ✅ Fetch all user details
  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const res = await axios.get(`${API_BASE}/userDetails`);
        setAllUserDetails(res.data);
      } catch (error) {
        console.error("Error fetching user details:", error.response?.data || error.message);
      }
    };
    fetchUserDetails();
  }, []);

  // context.jsx mein handleLogin aur handleSignup functions update karo:

/// context.jsx mein handleLogin aur handleSignup:

// ✅ Handle Login (NO NAVIGATION HERE)
const handleLogin = async (data) => {
  try {
    const res = await axios.post(`${API_BASE}/user/login`, data);
    console.log("Login response:", res.data);
    
    // Save to SESSION storage
    sessionStorage.setItem("user", JSON.stringify(res.data));
    
    setUser(res.data);
    setIsLogin(true);
    
    // ✅ DO NOT navigate here - Login.jsx will handle it
    // navigate("/dashboard"); // ❌ REMOVE THIS
    
    return res.data; // Return user data
    
  } catch (error) {
    console.error("Login error:", error.response?.data || error.message);
    throw error; // Throw error
  }
};

// ✅ Handle Signup (NO NAVIGATION HERE)
const handleSignup = async (data) => {
  try {
    const res = await axios.post(`${API_BASE}/user/signup`, data);
    console.log("Signup response:", res.data);
    
    // Save to SESSION storage
    sessionStorage.setItem("user", JSON.stringify(res.data));
    
    setUser(res.data);
    setIsLogin(true);
    
    // ✅ DO NOT navigate here - Login.jsx will handle it
    // navigate("/dashboard"); // ❌ REMOVE THIS
    
    return res.data; // Return user data
    
  } catch (error) {
    console.error("Signup error:", error.response?.data || error.message);
    throw error; // Throw error
  }
};

  // ✅ Handle Logout
  const handleLogout = () => {
    console.log("Logging out...");
    
    // ✅ Clear from SESSION storage
    sessionStorage.removeItem("user");
    sessionStorage.clear();
    
    // Optional: Also clear localStorage if you were using it
    localStorage.removeItem("user");
    
    // Reset state
    setUser(null);
    setIsLogin(false);
    
    // Redirect to home
    navigate("/");
    
    console.log("✅ Logout successful");
  };

  // ✅ Get all users
  const getUsers = async () => {
    try {
      const res = await axios.get(`${API_BASE}/userDetails`);
      setAllUsers(res.data);
    } catch (error) {
      console.error("Error fetching all users:", error.response?.data || error.message);
    }
  };

  // ✅ Fetch entrepreneurs
  const getEntrepreneurs = async () => {
    try {
      const res = await axios.get(`${API_BASE}/userDetails/entrepreneurs`);
      setEntrepreneurs(res.data);
    } catch (error) {
      console.error("Error fetching entrepreneurs:", error.response?.data || error.message);
    }
  };

  // In context.js, update getRequests function:
const getRequests = async () => {
  try {
    if (!user?._id) {
      console.warn("No user ID found for fetching requests");
      setRequests([]);
      return;
    }
    
    // Get ALL requests for user (not just pending)
    const res = await axios.get(`${API_BASE}/requests/user/${user._id}`);
    
    if (res.data) {
      setRequests(Array.isArray(res.data) ? res.data : [res.data]);
      console.log("Requests fetched:", res.data.length);
    }
  } catch (error) {
    console.error("Error fetching requests:", error);
    setRequests([]);
  }
};


  // ✅ Send collaboration request
  const sendCollaborationRequest = async (receiverId) => {
    if (!user?._id) {
      alert("Please login first");
      navigate("/login");
      return;
    }

    try {
      const response = await axios.post(`${API_BASE}/requests`, {
        sender: user._id,
        receiver: receiverId,
        message: "Interested in collaboration!"
      });

      alert("Collaboration request sent successfully!");
      
      // Refresh requests
      getRequests();
      
      return response.data;
    } catch (err) {
      console.error("Request error:", err.response?.data || err.message);
      
      if (err.response?.status === 400 && err.response.data.message === "Request already pending") {
        alert("You already have a pending request with this user.");
      } else {
        alert("Failed to send request. Try again.");
      }
      
      throw err;
    }
  };

  // ✅ Fetch all calendar events
  const fetchAllMeetings = async () => {
    try {
      const res = await axios.get(`${API_BASE}/calendars`);
      const formatted = res.data.map(event => ({
        ...event,
        start: new Date(event.start),
        end: new Date(event.end)
      }));
      setEvents(formatted);
    } catch (error) {
      console.error("Error fetching meetings:", error.response?.data || error.message);
    }
  };

  // ✅ Add new meeting
  const addMeeting = async (title, start, end) => {
    try {
      const res = await axios.post(`${API_BASE}/calendars`, {
        title,
        start,
        end
      });

      const newEvent = {
        ...res.data,
        start: new Date(res.data.start),
        end: new Date(res.data.end)
      };

      setEvents(prev => [...prev, newEvent]);
    } catch (error) {
      console.error("Error adding meeting:", error.response?.data || error.message);
    }
  };

  // ✅ Fetch all documents
  const fetchAllDocuments = async () => {
    try {
      const res = await axios.get(`${API_BASE}/documents`);
      setAllDocuments(res.data);
    } catch (error) {
      console.error("Error fetching documents:", error.response?.data || error.message);
    }
  };

  // ✅ Upload document
  const uploadDocument = async (file) => {
    if (!file || !user?._id) return;

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", user._id);

      await axios.post(`${API_BASE}/documents/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      fetchAllDocuments(); // refresh list
    } catch (error) {
      console.error("Upload error:", error.response?.data || error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) {
      uploadDocument(e.target.files[0]);
    }
  };

  // ✅ Auto logout on tab close/browser close
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Session storage automatically clears
      console.log("Tab/window closing...");
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // ✅ Load initial data when logged in
  useEffect(() => {
    if (isLogin) {
      getUsers();
      getEntrepreneurs();
      fetchAllMeetings();
      fetchAllDocuments();
      getRequests();
    }
  }, [isLogin]);

  // ✅ Auto refresh requests
  useEffect(() => {
    if (isLogin && user?._id) {
      getRequests();
      const interval = setInterval(getRequests, 30000); // every 30 sec
      return () => clearInterval(interval);
    }
  }, [isLogin, user]);

  return (
    <ProjectContext.Provider
      value={{
        allUserDetails,
        user,
        allRequests,
        isLogin,
        setIsLogin,
        handleLogin,
        handleSignup,
        handleLogout,
        allUsers,
        entrepreneurs,
        events,
        navigate,
        addMeeting,
        fetchAllMeetings,
        getRequests,
        allDocuments,
        uploadDocument,
        handleFileChange,
        uploading,
        sendCollaborationRequest
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}