import React, { useContext, useState, useEffect } from "react";
import { Search, Filter, MessageSquare, Users, TrendingUp, Building2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Navbar from "../../components/NavBar/navBar";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import { ProjectContext } from "../../context/context";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function InvestorDashboard() {
  const { user, entrepreneurs = [], allRequests = [] } = useContext(ProjectContext);
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [filteredEntrepreneurs, setFilteredEntrepreneurs] = useState([]);
  const [localRequests, setLocalRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStartups: 0,
    industries: 0,
    connections: 0
  });

  // Initialize requests
  useEffect(() => {
    if (allRequests.length > 0) {
      setLocalRequests(allRequests);
    } else {
      fetchRequests();
    }
  }, [allRequests]);

  // Filter entrepreneurs based on search
  useEffect(() => {
    const filtered = entrepreneurs.filter(
      (ent) =>
        (ent.name && ent.name.toLowerCase().includes(search.toLowerCase())) ||
        (ent.details?.companyName && ent.details.companyName.toLowerCase().includes(search.toLowerCase())) ||
        (ent.details?.interests && ent.details.interests.toLowerCase().includes(search.toLowerCase()))
    );
    setFilteredEntrepreneurs(filtered);
    
    // Calculate stats
    const industriesSet = new Set();
    entrepreneurs.forEach(ent => {
      if (ent.details?.interests) {
        ent.details.interests.split(',').forEach(ind => {
          if (ind.trim()) industriesSet.add(ind.trim());
        });
      }
    });
    
    // Count accepted connections
    const connections = localRequests.filter(r => 
      r.sender === user?._id && r.status === "accepted"
    ).length;

    setStats({
      totalStartups: entrepreneurs.length,
      industries: industriesSet.size,
      connections
    });
  }, [search, entrepreneurs, localRequests, user]);

  const fetchRequests = async () => {
    if (!user?._id) return;
    try {
      const res = await axios.get(`${API_BASE}/requests/pending/${user._id}`);
      setLocalRequests(res.data || []);
    } catch (err) {
      console.error("Fetch requests error:", err);
      setLocalRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (startupId) => {
    if (!user?._id) {
      alert("Please login first");
      return;
    }

    // Check existing request
    const existingRequest = localRequests.find(
      (r) => r.sender === user._id && r.receiver === startupId
    );

    if (existingRequest) {
      if (existingRequest.status === "pending") {
        alert("⚠️ Request already pending. Please wait for entrepreneur's response.");
        return;
      } else if (existingRequest.status === "accepted") {
        alert("✅ Request accepted! You can now message them.");
        navigate(`/messages?user=${startupId}`);
        return;
      } else if (existingRequest.status === "rejected") {
        if (!window.confirm("Your previous request was rejected. Send a new request?")) {
          return;
        }
      }
    }

    // Send new request
    try {
      const response = await axios.post(`${API_BASE}/requests`, {
        sender: user._id,
        receiver: startupId,
        message: "Interested in collaboration!"
      });

      alert("✅ Collaboration request sent successfully!");
      
      // Update local state immediately
      setLocalRequests(prev => [...prev, response.data]);
      
    } catch (err) {
      console.error("Send request error:", err);
      
      if (err.response?.status === 400) {
        if (err.response.data.message === "Request already pending") {
          alert("⚠️ You already have a pending request with this startup.");
          // Refresh requests to get latest data
          fetchRequests();
        } else {
          alert(err.response.data.message || "Failed to send request.");
        }
      } else {
        alert("Failed to send request. Please try again.");
      }
    }
  };

  const handleWithdrawRequest = async (requestId, startupId) => {
    if (!window.confirm("Are you sure you want to withdraw this request?")) {
      return;
    }
    
    try {
      await axios.delete(`${API_BASE}/requests/${requestId}`);
      alert("✅ Request withdrawn successfully!");
      
      // Update local state
      setLocalRequests(prev => prev.filter(req => req._id !== requestId));
      
    } catch (err) {
      console.error("Withdraw error:", err);
      alert("Failed to withdraw request.");
    }
  };

  const handleMessageClick = (entId) => {
    navigate(`/messages?user=${entId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="flex">
        <InvestorSidebar />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 space-y-8 flex-1">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Welcome back, {user?.name || "Investor"}
              </h1>
              <p className="mt-1 text-gray-600">Discover promising startups</p>
            </div>
          </header>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Building2 className="text-blue-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Startups</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalStartups}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Industries</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.industries}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Users className="text-purple-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Your Connections</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.connections}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search startups, industries, or keywords..."
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-300 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-sm transition-shadow"
            />
          </div>

          {/* Filter Tags */}
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-2 text-gray-700">
              <Filter size={18} />
              <span className="font-medium text-sm">Filter by:</span>
            </div>
            {["FinTech", "CleanTech", "HealthTech", "AgTech", "All"].map((tag) => (
              <button
                key={tag}
                onClick={() => {
                  if (tag === "All") {
                    setSearch("");
                  } else {
                    setSearch(tag);
                  }
                }}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  search === tag || (tag === "All" && !search)
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-gray-300 hover:border-indigo-400 hover:text-indigo-600"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Featured Startups */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-900">Featured Startups</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading ? (
                <div className="col-span-3 text-center py-10">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
                  <p className="mt-2 text-gray-500">Loading startups...</p>
                </div>
              ) : filteredEntrepreneurs.length === 0 ? (
                <div className="col-span-3 text-center py-10 bg-white rounded-xl border border-gray-200">
                  <p className="text-gray-500">No startups found. Try changing your search.</p>
                </div>
              ) : (
                filteredEntrepreneurs.map((startup) => {
                  // Find request for this startup
                  const existingReq = localRequests.find(
                    (r) => r.sender === user?._id && r.receiver === startup._id
                  );

                  return (
                    <div
                      key={startup._id}
                      className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-indigo-200/70 transition-all duration-200"
                    >
                      <div className="p-6">
                        {/* Startup Header */}
                        <div className="flex items-start gap-4 mb-4">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                            {startup.name?.charAt(0) || "S"}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg text-gray-900">
                              {startup.name || "Unknown Founder"}
                            </h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {startup.details?.companyName || "Startup"}
                            </p>
                          </div>
                        </div>

                        {/* Industry & Location Tags */}
                        <div className="flex flex-wrap gap-2 mb-4">
                          {startup.details?.interests && startup.details.interests.split(',').map((interest, i) => (
                            <span
                              key={i}
                              className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full"
                            >
                              {interest.trim()}
                            </span>
                          ))}
                          {startup.details?.location && (
                            <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                              {startup.details.location}
                            </span>
                          )}
                          {startup.details?.founded && (
                            <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                              Founded {startup.details.founded}
                            </span>
                          )}
                        </div>

                        {/* Description */}
                        <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                          {startup.details?.overview || "No description available"}
                        </p>

                        {/* Action Buttons */}
                        <div className="mt-4">
                          {existingReq?.status === "accepted" ? (
                            <button
                              onClick={() => handleMessageClick(startup._id)}
                              className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center justify-center gap-2 transition-colors"
                            >
                              <MessageSquare size={16} />
                              Message
                            </button>
                          ) : existingReq?.status === "pending" ? (
                            <div className="space-y-2">
                              <button
                                className="w-full px-4 py-2 bg-gray-300 text-gray-600 rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
                                disabled
                              >
                                <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-gray-600 rounded-full"></div>
                                Request Pending
                              </button>
                              <button
                                onClick={() => handleWithdrawRequest(existingReq._id, startup._id)}
                                className="w-full text-xs text-red-600 hover:text-red-800 underline"
                              >
                                Withdraw Request
                              </button>
                            </div>
                          ) : existingReq?.status === "rejected" ? (
                            <button
                              onClick={() => handleSendRequest(startup._id)}
                              className="w-full px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 flex items-center justify-center gap-2 transition-colors"
                            >
                              🔄 Try Again
                            </button>
                          ) : (
                            <button
                              onClick={() => handleSendRequest(startup._id)}
                              className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                            >
                              Send Collaboration Request
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}