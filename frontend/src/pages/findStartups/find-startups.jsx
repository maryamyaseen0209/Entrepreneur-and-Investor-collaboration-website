import { useState, useEffect, useContext } from "react";
import { Search, Filter, MessageSquare, Eye, Send as SendIcon, Users, Calendar, TrendingUp } from "lucide-react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/NavBar/navBar";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import { ProjectContext } from "../../context/context";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function FindStartups() {
  const { user: contextUser, sendCollaborationRequest } = useContext(ProjectContext);
  const navigate = useNavigate();

  // ✅ Get user from session storage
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

  const [startups, setStartups] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [localRequests, setLocalRequests] = useState([]);
  const [stats, setStats] = useState({
    totalStartups: 0,
    industries: 0,
    connections: 0
  });

  // Filters
  const [industries, setIndustries] = useState([]);
  const [funding, setFunding] = useState("");
  const [locations, setLocations] = useState([]);

  // ✅ Redirect if no user
  useEffect(() => {
    if (!user || !user._id) {
      console.log("No user found, redirecting to login");
      navigate('/login');
    }
  }, [user, navigate]);

  // ✅ Fetch user's requests
  useEffect(() => {
    const fetchUserRequests = async () => {
      if (!user?._id) return;
      
      try {
        const res = await axios.get(`${API_BASE}/requests/pending/${user._id}`);
        console.log("User requests fetched:", res.data.length);
        setLocalRequests(res.data || []);
      } catch (err) {
        console.error("Error fetching requests:", err);
        setLocalRequests([]);
      }
    };

    if (user?._id) {
      fetchUserRequests();
    }
  }, [user]);

  // ✅ Fetch startups
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await axios.get(`${API_BASE}/userDetails/entrepreneurs`);
        console.log("Startups fetched:", res.data.length);

        const normalized = res.data.map((item) => ({
          ...item,
          _id: item._id || item.user?._id,
          name: item.name || item.user?.name || "Unknown Founder",
          company: item.details?.companyName || "Unnamed Startup",
          industry: item.details?.interests || "",
          location: item.details?.location || "N/A",
          founded: item.details?.founded || "N/A",
          pitch: item.details?.overview || item.details?.about || "No pitch available",
          fundingNeed: item.details?.fund || "Not specified",
          teamSize: item.details?.teamSize || "?",
        }));

        // Filter out current user if they appear in the list
        const filteredStartups = normalized.filter(startup => 
          startup.user?._id !== user?._id
        );

        setStartups(filteredStartups);
        setFiltered(filteredStartups);

        // Calculate stats
        const industriesSet = new Set();
        filteredStartups.forEach(startup => {
          if (startup.industry) {
            startup.industry.split(',').forEach(ind => {
              if (ind.trim()) industriesSet.add(ind.trim());
            });
          }
        });

        // Count accepted connections
        const connections = localRequests.filter(r => 
          r.sender === user?._id && r.status === "accepted"
        ).length;

        setStats({
          totalStartups: filteredStartups.length,
          industries: industriesSet.size,
          connections
        });

      } catch (err) {
        console.error("Error loading startups:", err);
        setError(err.response?.data?.message || "Failed to load startups.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, localRequests]);

  // ✅ Apply filters + search
  useEffect(() => {
    let result = [...startups];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          (s.name && s.name.toLowerCase().includes(q)) ||
          (s.company && s.company.toLowerCase().includes(q)) ||
          (s.pitch && s.pitch.toLowerCase().includes(q)) ||
          (s.industry && s.industry.toLowerCase().includes(q)) ||
          (s.location && s.location.toLowerCase().includes(q))
      );
    }

    if (industries.length > 0) {
      result = result.filter((s) => {
        const tags = (s.industry || "").split(",").map((t) => t.trim());
        return industries.some((ind) => tags.includes(ind));
      });
    }

    if (funding) {
      const map = {
        "<$500K": [0, 500000],
        "$500K - $1M": [500000, 1000000],
        "$1M - $5M": [1000000, 5000000],
        ">$5M": [5000000, Infinity],
      };
      const [min, max] = map[funding] || [0, Infinity];

      result = result.filter((s) => {
        const str = (s.fundingNeed || "").replace(/[$,]/g, "");
        let val = parseFloat(str) || 0;
        if (str.includes("M")) val *= 1000000;
        if (str.includes("K")) val *= 1000;
        return val >= min && (max === Infinity || val <= max);
      });
    }

    if (locations.length > 0) {
      result = result.filter((s) =>
        locations.some((loc) =>
          (s.location || "").toLowerCase().includes(loc.toLowerCase())
        )
      );
    }

    setFiltered(result);
  }, [startups, search, industries, funding, locations]);

  // ✅ Toggle filters
  const toggleIndustry = (ind) => {
    setIndustries((prev) =>
      prev.includes(ind) ? prev.filter((i) => i !== ind) : [...prev, ind]
    );
  };

  const toggleLocation = (loc) => {
    setLocations((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  // ✅ Get request status for a startup
  const getRequestStatus = (startupId) => {
    if (!user?._id || !localRequests) return "none";

    const req = localRequests.find(
      (r) => r.sender === user._id && r.receiver === startupId
    );

    return req ? req.status : "none";
  };

  // ✅ Handle Send Request (SAME LOGIC AS InvestorDashboard)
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
        handleMessage(startupId);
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
      
      // Update stats
      setStats(prev => ({
        ...prev,
        connections: prev.connections // Don't increment yet, wait for acceptance
      }));
      
    } catch (err) {
      console.error("Send request error:", err);
      
      if (err.response?.status === 400) {
        if (err.response.data.message === "Request already pending") {
          alert("⚠️ You already have a pending request with this startup.");
          // Refresh requests
          const res = await axios.get(`${API_BASE}/requests/pending/${user._id}`);
          setLocalRequests(res.data || []);
        } else {
          alert(err.response.data.message || "Failed to send request.");
        }
      } else {
        alert("Failed to send request. Please try again.");
      }
    }
  };

  // ✅ Handle Withdraw Request
  const handleWithdrawRequest = async (requestId) => {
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

  // ✅ Handle Message (Only if accepted)
  const handleMessage = (startupId) => {
    navigate(`/investor-messages`);
  };

  const handleViewProfile = (startupId) => {
    navigate(`/profile/${startupId}`);
  };

  // ✅ Loading state
  if (loading || !user) {
    return (
      <div className="min-h-screen bg-gray-50/60">
        <Navbar />
        <div className="flex">
          <InvestorSidebar />
          <div className="flex-1 p-6 w-full">
            <div className="animate-pulse space-y-8">
              <div className="h-10 w-64 bg-gray-200 rounded"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl border border-gray-200 p-6 space-y-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-gray-200"></div>
                      <div className="flex-1 space-y-3">
                        <div className="h-6 w-3/4 bg-gray-200 rounded"></div>
                        <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
                      </div>
                    </div>
                    <div className="h-16 bg-gray-100 rounded"></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="h-10 bg-gray-200 rounded"></div>
                      <div className="h-10 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60">
      <Navbar />

      <div className="flex">
        <InvestorSidebar />

        <div className="flex-1 p-4 sm:p-6 lg:p-8 w-full">

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
              {error}
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters Sidebar */}
            <aside className="lg:w-72 xl:w-80 bg-white rounded-xl border border-gray-200 shadow-sm p-6 h-fit lg:sticky lg:top-8">
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Filter size={20} className="text-indigo-600" />
                Filters
              </h2>

              <div className="mb-8">
                <h3 className="font-medium text-gray-800 mb-3">Industry</h3>
                {["FinTech", "CleanTech", "HealthTech", "AgTech"].map((ind) => (
                  <label
                    key={ind}
                    className="flex items-center gap-3 mb-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={industries.includes(ind)}
                      onChange={() => toggleIndustry(ind)}
                      className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-gray-700 text-[15px]">{ind}</span>
                  </label>
                ))}
              </div>

              <div className="mb-8">
                <h3 className="font-medium text-gray-800 mb-3">Funding Range</h3>
                {["<$500K", "$500K - $1M", "$1M - $5M", ">$5M"].map((range) => (
                  <label
                    key={range}
                    className="flex items-center gap-3 mb-3 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="funding"
                      checked={funding === range}
                      onChange={() => setFunding(range)}
                      className="w-5 h-5 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-gray-700 text-[15px]">{range}</span>
                  </label>
                ))}
              </div>

              <div>
                <h3 className="font-medium text-gray-800 mb-3">Location</h3>
                {["San Francisco, CA", "New York, NY", "Boston, MA"].map((loc) => (
                  <label
                    key={loc}
                    className="flex items-center gap-3 mb-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={locations.includes(loc)}
                      onChange={() => toggleLocation(loc)}
                      className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-gray-700 text-[15px]">{loc}</span>
                  </label>
                ))}
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  Find Startups
                </h1>
                <p className="text-gray-600 font-medium">
                  {filtered.length} {filtered.length === 1 ? "result" : "results"}
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative mb-8 w-full">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search startups by name, industry, or keywords..."
                  className="w-full pl-12 pr-5 py-3.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm"
                />
              </div>

              {/* Results */}
              {filtered.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <p className="text-gray-600 text-lg">
                    No startups match your filters.
                  </p>
                  <p className="text-gray-500 mt-2">
                    Try adjusting your search or filters.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-6 w-full">
                  {filtered.map((startup) => {
                    const requestStatus = getRequestStatus(startup._id);
                    
                    return (
                      <div
                        key={startup._id}
                        className="bg-white rounded-3xl border border-gray-200 overflow-hidden hover:shadow-2xl hover:border-indigo-200/70 transition-all duration-300 group"
                      >
                        <div className="p-8">
                          {/* Header */}
                          <div className="flex items-start gap-6 mb-6">
                            <div className="relative flex-shrink-0">
                              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl shadow-md">
                                {startup.name?.charAt(0) || "?"}
                              </div>
                              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-4 border-white shadow-sm"></span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-xl text-gray-900 group-hover:text-indigo-700 transition-colors truncate">
                                {startup.name}
                              </h3>
                              <p className="text-base font-medium text-gray-700 mt-1">
                                {startup.company}
                              </p>

                              <div className="flex flex-wrap gap-2 mt-3">
                                {(startup.industry || "")
                                  .split(",")
                                  .map((tag, i) => (
                                    <span
                                      key={i}
                                      className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-medium rounded-full"
                                    >
                                      {tag.trim()}
                                    </span>
                                  ))}
                                {startup.location && startup.location !== "N/A" && (
                                  <span className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                                    {startup.location}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Pitch */}
                          <p className="text-[15px] text-gray-600 mb-6 leading-relaxed line-clamp-4">
                            {startup.pitch}
                          </p>

                          {/* Stats */}
                          <div className="grid grid-cols-2 gap-6 mb-8 text-sm">
                            <div>
                              <p className="text-gray-500">Funding Need</p>
                              <p className="font-semibold text-gray-900 mt-0.5">
                                {startup.fundingNeed}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500">Team Size</p>
                              <p className="font-semibold text-gray-900 mt-0.5">
                                {startup.teamSize}
                              </p>
                            </div>
                          </div>

                          {/* ✅ FIXED: Action Buttons with same logic as InvestorDashboard */}
                          <div className="flex h-[45px] gap-4">
                            <button
                              onClick={() => handleViewProfile(startup._id)}
                              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition-all font-medium text-sm"
                            >
                              <Eye size={18} />
                              View Profile
                            </button>

                            {requestStatus === "accepted" ? (
                              <button
                                onClick={() => handleMessage(startup._id)}
                                className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all font-medium shadow-sm text-sm"
                              >
                                <MessageSquare size={18} />
                                Message
                              </button>
                            ) : requestStatus === "pending" ? (
                              <div className="flex-1 space-y-2">
                                <button
                                  className="w-full py-2 px-3 bg-gray-300 text-gray-600 rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
                                  disabled
                                >
                                  <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-gray-600 rounded-full"></div>
                                  Request Pending
                                </button>
                                <button
                                  onClick={() => {
                                    const req = localRequests.find(r => 
                                      r.sender === user._id && r.receiver === startup._id
                                    );
                                    if (req) handleWithdrawRequest(req._id);
                                  }}
                                  className="w-full text-xs text-red-600 hover:text-red-800 underline"
                                >
                                  Withdraw Request
                                </button>
                              </div>
                            ) : requestStatus === "rejected" ? (
                              <button
                                onClick={() => handleSendRequest(startup._id)}
                                className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-all font-medium shadow-sm text-sm"
                              >
                                🔄 Try Again
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSendRequest(startup._id)}
                                className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all font-medium shadow-sm text-sm"
                              >
                                <SendIcon size={18} />
                                Send Request
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}