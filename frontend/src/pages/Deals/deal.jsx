// src/pages/InvestmentDeals.jsx
import { useState, useEffect } from "react";
import { Search, Plus, Filter } from "lucide-react";
import axios from "axios";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import Navbar from "../../components/NavBar/navBar";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function InvestmentDeals() {
  const [deals, setDeals] = useState([]);
  const [filteredDeals, setFilteredDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all, Due Diligence, Term Sheet, etc.

  useEffect(() => {
    const fetchDeals = async () => {
      try {
        setLoading(true);

        // Fetch deals from your backend
        // Assuming you have: GET /api/deal
        // And it returns populated startup info
        const res = await axios.get(`${API_BASE}/deal`);

        // If your backend doesn't populate startup name/avatar yet,
        // you can enhance it later with .populate('userDetail', 'companyName ...')
        const normalized = res.data.map(deal => ({
          ...deal,
          startupName: deal.userDetail?.companyName || "Unknown Startup",
          startupAvatar: deal.userDetail?.image || null,
          industry: deal.userDetail?.interests?.split(",")[0]?.trim() || "N/A",
          amount: deal.amount || "—",
          equity: deal.equity ? `${deal.equity}%` : "—",
          status: deal.status || "proposed",
          stage: deal.stage || "N/A",
          lastActivity: deal.updatedAt
            ? new Date(deal.updatedAt).toLocaleDateString("en-GB")
            : "—",
        }));

        setDeals(normalized);
        setFilteredDeals(normalized);
      } catch (err) {
        console.error("Error fetching deals:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDeals();
  }, []);

  // Filter & search
  useEffect(() => {
    let result = [...deals];

    // Search by startup name or industry
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        d =>
          d.startupName.toLowerCase().includes(q) ||
          d.industry.toLowerCase().includes(q)
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      result = result.filter(d => d.status === statusFilter);
    }

    setFilteredDeals(result);
  }, [deals, search, statusFilter]);

  const stats = {
    totalInvestment: deals.reduce((sum, d) => sum + (parseFloat(d.amount?.replace(/[$,M]/g, "")) || 0) * (d.amount?.includes("M") ? 1000000 : 1), 0),
    activeDeals: deals.filter(d => ["Due Diligence", "Term Sheet", "Negotiation"].includes(d.status)).length,
    portfolioCompanies: new Set(deals.map(d => d.startupName)).size,
    closedThisMonth: deals.filter(d => {
      if (d.status !== "closed") return false;
      const date = new Date(d.updatedAt);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length,
  };

  const statusOptions = ["all", "Due Diligence", "Term Sheet", "Negotiation", "Closed"];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading your investment deals...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="flex">
        <InvestorSidebar />

        <div className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Investment Deals
              </h1>
              <p className="mt-1 text-gray-600">
                Track and manage your investment pipeline
              </p>
            </div>

            <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-sm transition-colors">
              <Plus size={18} />
              Add Deal
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-6 mb-10">
            <StatCard label="Total Investment" value={`$${stats.totalInvestment.toLocaleString()}M`} icon="$" color="blue" />
            <StatCard label="Active Deals" value={stats.activeDeals} icon="↑" color="green" />
            <StatCard label="Portfolio Companies" value={stats.portfolioCompanies} icon="👥" color="amber" />
            <StatCard label="Closed This Month" value={stats.closedThisMonth} icon="📅" color="purple" />
          </div>

          {/* Search + Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search deals by startup name or industry..."
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <Filter size={18} className="text-gray-500" />
              {statusOptions.map(opt => (
                <button
                  key={opt}
                  onClick={() => setStatusFilter(opt)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    statusFilter === opt
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {opt === "all" ? "All" : opt}
                </button>
              ))}
            </div>
          </div>

          {/* Deals Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Startup
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Equity
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Stage
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Last Activity
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredDeals.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-gray-500">
                        No deals found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredDeals.map(deal => (
                      <tr key={deal._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-medium">
                              {deal.startupName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{deal.startupName}</p>
                              <p className="text-sm text-gray-500">{deal.industry}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-gray-900 font-medium">
                          {deal.amount}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-gray-900 font-medium">
                          {deal.equity}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <span
                            className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                              deal.status === "Due Diligence"
                                ? "bg-blue-100 text-blue-800"
                                : deal.status === "Term Sheet"
                                ? "bg-teal-100 text-teal-800"
                                : deal.status === "Negotiation"
                                ? "bg-amber-100 text-amber-800"
                                : deal.status === "Closed"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {deal.status}
                          </span>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-gray-600">
                          {deal.stage}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-gray-600">
                          {deal.lastActivity}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-right">
                          <button className="text-indigo-600 hover:text-indigo-800 font-medium">
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <Footer/>
    </div>
  );
}

// Reusable Stat Card
function StatCard({ label, value, icon, color }) {
  const colors = {
    blue: "bg-blue-100 text-blue-700",
    green: "bg-green-100 text-green-700",
    amber: "bg-amber-100 text-amber-700",
    purple: "bg-purple-100 text-purple-700",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      </div>
    </div>
  );
}