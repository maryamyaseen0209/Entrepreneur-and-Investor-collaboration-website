import React, { useContext, useEffect, useState } from "react";
import {
  Mail,
  Check,
  X,
  Users,
  Calendar,
  TrendingUp,
  AlertCircle,
  PlusCircle,
  Link,
  Bell,
} from "lucide-react";
import axios from "axios";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function EntrepreneurDashboard() {
  const { user, allRequests, getRequests } = useContext(ProjectContext);

  const [requests, setRequests] = useState(allRequests || []);
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Fetch requests on mount and when user logs in
  useEffect(() => {
    const fetchRequests = async () => {
      if (!user?._id) return;

      setLoadingRequests(true);
      try {
        await getRequests(); // This updates allRequests in context
      } catch (err) {
        console.error("Failed to fetch requests:", err);
      } finally {
        setLoadingRequests(false);
      }
    };

    fetchRequests();
  }, [user]);

  // Sync local state with context whenever allRequests changes
  useEffect(() => {
    setRequests(allRequests || []);
  }, [allRequests]);

  // Handle Accept/Reject
  const handleUpdateStatus = async (reqId, newStatus) => {
    try {
      const res = await axios.put(`${API_BASE}/requests/${reqId}`, {
        status: newStatus,
      });

      // Update local state immediately
      setRequests((prev) =>
        prev.map((r) => (r._id === reqId ? { ...r, status: newStatus } : r)),
      );

      alert(
        `Request ${newStatus === "accepted" ? "accepted" : "rejected"} successfully!`,
      );
    } catch (err) {
      console.error("Update request error:", err.response?.data || err.message);
      alert(err.response?.data?.message || "Failed to update request");
    }
  };
  // EntrepreneurDashboard.jsx mein:
useEffect(() => {
  const fetchDirect = async () => {
    if (!user?._id) return;
    
    try {
      console.log("🔍 Direct fetch for user:", user._id);
      const res = await axios.get(`http://localhost:4009/requests/pending/${user._id}`);
      console.log("✅ Direct API response:", res.data);
      setRequests(res.data);
    } catch (err) {
      console.error("❌ Direct fetch error:", err);
    }
  };
  
  fetchDirect();
}, [user]);

  // Filter only pending requests for display
  const pendingRequests = Array.isArray(requests)
    ? requests.filter((r) => r.status === "pending")
    : [];
  const pendingCount = Array.isArray(requests) 
  ? requests.filter(r => r.status === "pending").length 
  : 0;

const acceptedCount = Array.isArray(requests) 
  ? requests.filter(r => r.status === "accepted").length 
  : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="flex">
        <EntrepreneurSidebar />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 space-y-8 flex-1">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Welcome back, {user?.name || "Entrepreneur"}
              </h1>
              <p className="mt-1 text-gray-600">
                Here's what's new with your startup today
              </p>
            </div>

            <Link
              to="/investors"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              <PlusCircle size={18} />
              Find Investors
            </Link>
          </header>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-6">
            <StatCard
              icon={<Bell />}
              label="Pending Requests"
              value={pendingCount}
              color="indigo"
            />
            <StatCard
              icon={<Users />}
              label="Total Connections"
              value={acceptedCount}
              color="emerald"
            />
            <StatCard
              icon={<Calendar />}
              label="Upcoming Meetings"
              value="3"
              color="amber"
            />
            <StatCard
              icon={<TrendingUp />}
              label="Profile Views"
              value="187"
              color="violet"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 xl:gap-8">
            {/* Pending Collaboration Requests */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="border-b border-gray-100 bg-gray-50/70 px-6 py-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Mail size={18} className="text-indigo-600" />
                  Pending Collaboration Requests ({pendingCount})
                </h2>
              </div>

              {loadingRequests ? (
                <div className="p-6 text-center text-gray-500">
                  Loading requests...
                </div>
              ) : pendingRequests.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="divide-y divide-gray-100">
                  {pendingRequests.map((req) => (
                    <div
                      key={req._id}
                      className="p-5 hover:bg-gray-50/60 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="space-y-1">
                          <h3 className="font-medium text-gray-900">
                            {req.sender?.name || "Investor"}
                          </h3>
                          <p className="text-sm text-gray-600">{req.message}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Sent {new Date(req.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() =>
                              handleUpdateStatus(req._id, "accepted")
                            }
                            className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors flex items-center gap-2"
                          >
                            <Check size={16} />
                            Accept
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateStatus(req._id, "rejected")
                            }
                            className="rounded-md bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition-colors flex items-center gap-2"
                          >
                            <X size={16} />
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recommended Investors (keep your existing code here) */}
            {/* ... your recommended investors section ... */}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// Keep your existing StatCard, EmptyState, etc. components
// ... paste them here ...

// Reusable StatCard, RequestStatusBadge, EmptyState components (same as your code)
function StatCard({ icon, label, value, color = "indigo" }) {
  const colorMap = {
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    violet: "bg-violet-100 text-violet-700",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center gap-4 transition-transform hover:scale-[1.02]">
      <div className={`p-3 rounded-full ${colorMap[color]}`}>{icon}</div>
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function RequestStatusBadge({ status }) {
  const styles = {
    accepted: "bg-emerald-100 text-emerald-800 border-emerald-200",
    rejected: "bg-red-100 text-red-800 border-red-200",
    pending: "bg-amber-100 text-amber-800 border-amber-200",
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border capitalize ${styles[status] || "bg-gray-100 text-gray-800"}`}
    >
      {status}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="py-16 px-6 text-center">
      <div className="mx-auto w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <AlertCircle className="text-gray-400" size={28} />
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-1">
        No requests yet
      </h3>
      <p className="text-gray-500 text-sm">
        When investors show interest, their requests will appear here.
      </p>
    </div>
  );
}
