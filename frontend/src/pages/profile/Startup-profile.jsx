// src/pages/StartupProfile.jsx (FIXED)
import { useState, useEffect, useContext } from "react";
import { Edit, FileText, DollarSign, Send as SendIcon, MessageSquare } from "lucide-react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function StartupProfile() {
  const { id } = useParams();
  const { user: currentUser, sendCollaborationRequest, allRequests } = useContext(ProjectContext);
  const navigate = useNavigate();

  const [profileUser, setProfileUser] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requestStatus, setRequestStatus] = useState("none");

  const isOwnProfile = currentUser?._id === id;

  // ✅ FIX 1: Better error handling in fetch
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log("Fetching profile for ID:", id);

        // Fetch user
        const userRes = await axios.get(`${API_BASE}/user/${id}`);
        console.log("User data:", userRes.data);
        setProfileUser(userRes.data);

        // Fetch details
        try {
          const detailsRes = await axios.get(`${API_BASE}/userDetails/user/${id}`);
          console.log("Details data:", detailsRes.data);
          setDetails(detailsRes.data);
        } catch (detailsErr) {
          console.log("No details found for user");
          setDetails(null);
        }

      } catch (err) {
        console.error("Fetch error:", err);
        if (err.response?.status === 404) {
          setError("User not found");
        } else {
          setError("Failed to load profile. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProfile();
  }, [id]);

  // ✅ FIX 2: Check request status properly
  useEffect(() => {
    if (!isOwnProfile && currentUser && profileUser && allRequests.length > 0) {
      console.log("Checking request status between:", currentUser._id, "and", id);
      
      const existingRequest = allRequests.find(r => {
        const senderId = r.sender?._id || r.sender;
        const receiverId = r.receiver?._id || r.receiver;
        
        return (
          (senderId === currentUser._id && receiverId === id) ||
          (receiverId === currentUser._id && senderId === id)
        );
      });
      
      if (existingRequest) {
        console.log("Request found:", existingRequest.status);
        setRequestStatus(existingRequest.status);
      } else {
        console.log("No request found");
        setRequestStatus("none");
      }
    }
  }, [allRequests, currentUser, id, profileUser, isOwnProfile]);

  const handleSendRequest = async () => {
    if (!currentUser) {
      alert("Please login first");
      navigate("/login");
      return;
    }
    await sendCollaborationRequest(id);
  };

  const handleMessage = () => {
    navigate(`/messages?user=${id}`);
  };

  // ✅ FIX 3: Better loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex">
          {currentUser?.role?.toLowerCase() === "entrepreneur" && <EntrepreneurSidebar />}
          {currentUser?.role?.toLowerCase() === "investor" && <InvestorSidebar />}
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading profile...</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex">
          {currentUser?.role?.toLowerCase() === "entrepreneur" && <EntrepreneurSidebar />}
          {currentUser?.role?.toLowerCase() === "investor" && <InvestorSidebar />}
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-500 text-6xl mb-4">😕</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Error</h2>
              <p className="text-gray-600">{error}</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex">
          {currentUser?.role?.toLowerCase() === "entrepreneur" && <EntrepreneurSidebar />}
          {currentUser?.role?.toLowerCase() === "investor" && <InvestorSidebar />}
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-gray-400 text-6xl mb-4">👤</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">User Not Found</h2>
              <p className="text-gray-600">The profile you're looking for doesn't exist.</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // ✅ Determine role for display
  const displayRole = profileUser.role?.toLowerCase() || "entrepreneur";
  const displayName = profileUser.name || "Unknown User";
  const company = details?.companyName || `${displayName}'s Startup`;

  // ✅ Check if should show buttons
  const shouldShowButtons = !isOwnProfile && 
                           currentUser && 
                           currentUser.role?.toLowerCase() === "investor" && 
                           displayRole === "entrepreneur";

  const showMessageButton = shouldShowButtons && requestStatus === "accepted";

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="flex">
        {currentUser?.role?.toLowerCase() === "entrepreneur" && <EntrepreneurSidebar />}
        {currentUser?.role?.toLowerCase() === "investor" && <InvestorSidebar />}

        <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Profile Header */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 mb-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
              <div className="flex items-start gap-5">
                <div className="relative flex-shrink-0">
                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-3xl shadow-md">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute bottom-1 right-1 w-5 h-5 bg-green-500 rounded-full border-4 border-white"></span>
                </div>

                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                      {displayName}
                    </h1>

                    {isOwnProfile && (
                      <button
                        onClick={() => navigate("/edit-profile")}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                      >
                        <Edit size={16} />
                        Edit Profile
                      </button>
                    )}
                  </div>

                  <p className="text-lg text-gray-700 font-medium">
                    Founder at <span className="font-semibold">{company}</span>
                  </p>

                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                      Online
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {profileUser.role || "Entrepreneur"}
                    </span>
                    {details?.stage && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                        {details.stage} stage
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* ✅ Action Buttons - Fixed */}
              {shouldShowButtons && (
                <div className="flex gap-3">
                  {showMessageButton ? (
                    <button
                      onClick={handleMessage}
                      className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                      <MessageSquare size={16} />
                      Message
                    </button>
                  ) : (
                    <button
                      onClick={handleSendRequest}
                      disabled={requestStatus === "pending"}
                      className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors shadow-sm ${
                        requestStatus === "pending"
                          ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      <SendIcon size={16} />
                      {requestStatus === "pending" ? "Request Pending" : "Send Request"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Rest of the profile content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* About & Overview */}
            <div className="lg:col-span-2 space-y-6">
              {/* About */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">About</h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {details?.about ||
                    "This founder is passionate about building innovative solutions. More information coming soon..."}
                </p>
              </div>

              {/* Overview / Pitch */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-5">Startup Overview</h2>
                <div className="space-y-6 text-gray-700">
                  <div>
                    <h3 className="font-medium text-gray-800 mb-2">Short Pitch</h3>
                    <p>{details?.overview || "No overview provided yet."}</p>
                  </div>

                  <div>
                    <h3 className="font-medium text-gray-800 mb-2">Interests & Focus Areas</h3>
                    <p className="text-gray-600">
                      {details?.interests
                        ? details.interests.split(",").map((tag, i) => (
                            <span
                              key={i}
                              className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 text-sm rounded-full mr-2 mb-2"
                            >
                              {tag.trim()}
                            </span>
                          ))
                        : "Not specified"}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-medium text-gray-800 mb-2">Location</h3>
                    <p>{details?.location || "Not specified"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar - Funding & Documents */}
            <div className="space-y-6">
              {/* Funding Info */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
                <h2 className="text-xl font-semibold mb-5 flex items-center gap-2">
                  <DollarSign size={20} className="text-indigo-600" />
                  Funding Information
                </h2>

                <div className="space-y-4 text-gray-700">
                  <div>
                    <p className="text-sm text-gray-500">Looking for</p>
                    <p className="font-medium">{details?.investment || "—"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Target Amount</p>
                    <p className="font-medium">{details?.fund || "Not disclosed"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Current Stage</p>
                    <p className="font-medium">{details?.stage || "—"}</p>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
                <h2 className="text-xl font-semibold mb-5 flex items-center gap-2">
                  <FileText size={20} className="text-indigo-600" />
                  Documents
                </h2>

                <div className="space-y-3">
                  <div className="p-3 bg-gray-50 rounded-lg flex items-center justify-between hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-3">
                      <FileText size={18} className="text-gray-500" />
                      <div>
                        <p className="font-medium">Pitch Deck</p>
                        <p className="text-xs text-gray-500">PDF • 2.4 MB</p>
                      </div>
                    </div>
                    <button className="text-indigo-600 hover:text-indigo-800 text-sm font-medium">
                      View
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}