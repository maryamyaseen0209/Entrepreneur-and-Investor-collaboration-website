// src/pages/UserProfile.jsx (own profile)
import { useState, useEffect, useContext } from "react";
import { Edit, FileText, DollarSign, Building, MapPin, Calendar, Users, Globe, Mail } from "lucide-react";
import axios from "axios";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import Footer from "../../components/footer/footer";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:4009";

export default function UserProfile() {
  const { user: contextUser } = useContext(ProjectContext);
  const navigate = useNavigate();
  
  // Get user from session storage as backup
  const getSessionUser = () => {
    try {
      const userStr = sessionStorage.getItem("user");
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  };
  
  const sessionUser = getSessionUser();
  const currentUser = contextUser || sessionUser;

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDetails = async () => {
      if (!currentUser?._id) {
        setError("No user found. Please login.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log("Fetching details for user ID:", currentUser._id);
        
        // Try different endpoints
        const res = await axios.get(`${API_BASE}/userDetails`);
        console.log("All user details:", res.data);
        
        // Find current user's details
        const userDetail = res.data.find(detail => 
          detail.user && detail.user._id === currentUser._id
        );
        
        if (userDetail) {
          console.log("Found user details:", userDetail);
          setDetails(userDetail);
        } else {
          // Try direct endpoint
          try {
            const directRes = await axios.get(`${API_BASE}/userDetails/user/${currentUser._id}`);
            setDetails(directRes.data);
          } catch (directErr) {
            console.log("Direct endpoint failed, using basic info");
            setDetails({
              companyName: currentUser.name + "'s Company",
              overview: "No description available",
              location: "Not specified",
              interests: "General",
              founded: "Not specified"
            });
          }
        }
      } catch (err) {
        console.error("Fetch error:", err);
        setError("Failed to load profile details. Using basic information.");
        // Fallback data
        setDetails({
          companyName: currentUser.name + "'s Company",
          overview: "Welcome to my profile!",
          location: "Not specified",
          interests: currentUser.role || "General",
          founded: new Date().getFullYear().toString()
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [currentUser]);

  // Redirect if no user
  useEffect(() => {
    if (!currentUser || !currentUser._id) {
      console.log("No user found, redirecting to login");
      navigate('/login');
    }
  }, [currentUser, navigate]);

  if (!currentUser || !currentUser._id) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex">
          <div className="w-1/4">
            {currentUser.role?.toLowerCase() === "entrepreneur" ? <EntrepreneurSidebar /> : <InvestorSidebar />}
          </div>
          <div className="w-3/4 p-8">
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600 text-lg">Loading your profile...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayName = currentUser.name || "User";
  const role = currentUser.role || "Member";
  const company = details?.companyName || `${displayName}'s ${role === "Investor" ? "Investment Firm" : "Company"}`;
  const email = currentUser.email || "No email provided";

  // Helper function to check role
  const isEntrepreneur = () => {
    const userRole = currentUser.role?.toLowerCase();
    return userRole === "entrepreneur" || userRole === "entrepreneurer";
  };

  const isInvestor = () => {
    const userRole = currentUser.role?.toLowerCase();
    return userRole === "investor";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="flex">
        <div className="w-1/4">
          {isEntrepreneur() ? <EntrepreneurSidebar /> : <InvestorSidebar />}
        </div>
        
        <div className="w-3/4 p-6 md:p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
            <button
              onClick={() => navigate('/edit-profile')}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Edit size={18} />
              Edit Profile
            </button>
          </div>

          {/* Profile Card */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-8 text-white">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="w-32 h-32 rounded-full bg-white flex items-center justify-center text-indigo-600 font-bold text-4xl shadow-lg">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <h2 className="text-3xl font-bold mb-2">{displayName}</h2>
                  <div className="flex flex-wrap items-center gap-4 mb-3">
                    <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full backdrop-blur-sm">
                      <Building size={16} />
                      {company}
                    </span>
                    <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full backdrop-blur-sm">
                      {role}
                    </span>
                    {details?.location && (
                      <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full backdrop-blur-sm">
                        <MapPin size={16} />
                        {details.location}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-white/90">
                    <Mail size={16} />
                    <span>{email}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Details Section */}
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* About */}
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <FileText size={20} className="text-indigo-600" />
                      About
                    </h3>
                    <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
                      {details?.overview || `Welcome to ${displayName}'s profile. ${isInvestor() ? 'Looking for investment opportunities.' : 'Building innovative solutions.'}`}
                    </p>
                  </div>

                  {/* Industry/Interests */}
                  {details?.interests && (
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Globe size={20} className="text-indigo-600" />
                        {isInvestor() ? "Investment Focus" : "Industry"}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {details.interests.split(',').map((interest, index) => (
                          <span
                            key={index}
                            className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium"
                          >
                            {interest.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    {details?.founded && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Calendar size={16} className="text-gray-500" />
                          <span className="text-sm text-gray-600">Founded</span>
                        </div>
                        <p className="font-semibold text-gray-900">{details.founded}</p>
                      </div>
                    )}

                    {details?.teamSize && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Users size={16} className="text-gray-500" />
                          <span className="text-sm text-gray-600">Team Size</span>
                        </div>
                        <p className="font-semibold text-gray-900">{details.teamSize} people</p>
                      </div>
                    )}

                    {details?.fund && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <DollarSign size={16} className="text-gray-500" />
                          <span className="text-sm text-gray-600">
                            {isInvestor() ? "Investment Size" : "Funding Need"}
                          </span>
                        </div>
                        <p className="font-semibold text-gray-900">{details.fund}</p>
                      </div>
                    )}

                    {details?.revenue && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <DollarSign size={16} className="text-green-500" />
                          <span className="text-sm text-gray-600">Revenue</span>
                        </div>
                        <p className="font-semibold text-gray-900">{details.revenue}</p>
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 rounded-xl border border-indigo-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Stats</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-indigo-700">0</p>
                        <p className="text-sm text-gray-600">Connections</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-indigo-700">0</p>
                        <p className="text-sm text-gray-600">Messages</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => navigate('/edit-profile')}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
            >
              <Edit size={18} />
              Edit Profile Details
            </button>
            
            {isEntrepreneur() && (
              <button
                onClick={() => navigate('/find-investors')}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <DollarSign size={18} />
                Find Investors
              </button>
            )}
            
            {isInvestor() && (
              <button
                onClick={() => navigate('/find-startups')}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <Building size={18} />
                Find Startups
              </button>
            )}
            
            <button
              onClick={() => navigate(isInvestor() ? '/investor-messages' : '/entrepreneur-messages')}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
            >
              <FileText size={18} />
              View Messages
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}