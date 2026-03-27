// src/pages/FindInvestors.jsx
import { useState, useEffect } from "react";
import { Search, Filter, MessageSquare, Eye } from "lucide-react";
import axios from "axios";
import { Link } from "react-router-dom";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar"; // or InvestorSidebar if separate
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function FindInvestors() {
  const [investors, setInvestors] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Filters
  const [focusAreas, setFocusAreas] = useState([]);
  const [investmentRange, setInvestmentRange] = useState("");
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    const fetchInvestors = async () => {
      try {
        setLoading(true);

        // Fetch all users with role "Investor" + their details
        const res = await axios.get(`${API_BASE}/userDetails/investors`);

        // Normalize data (add safe defaults)
        const normalized = res.data.map(item => ({
          _id: item._id,
          name: item.name || "Unknown Investor",
          company: item.details?.companyName || "Individual / Fund",
          focus: item.details?.interests || "",
          location: item.details?.location || "N/A",
          investmentRange: item.details?.fund || "Not specified",
          portfolioSize: item.details?.portfolioSize || "?",
          about: item.details?.about || "No bio available",
          image: item.details?.image,
        }));

        setInvestors(normalized);
        setFiltered(normalized);
      } catch (err) {
        console.error("Error loading investors:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchInvestors();
  }, []);

  // Filtering logic
  useEffect(() => {
    let result = [...investors];

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (inv) =>
          inv.name.toLowerCase().includes(q) ||
          inv.company.toLowerCase().includes(q) ||
          inv.focus.toLowerCase().includes(q) ||
          inv.about.toLowerCase().includes(q) ||
          inv.location.toLowerCase().includes(q)
      );
    }

    // Focus Areas
    if (focusAreas.length > 0) {
      result = result.filter((inv) => {
        const tags = (inv.focus || "").split(",").map(t => t.trim());
        return focusAreas.some(area => tags.includes(area));
      });
    }

    // Investment Range (basic parsing)
    if (investmentRange) {
      const map = {
        "< $500K": [0, 500000],
        "$500K - $1M": [500000, 1000000],
        "$1M - $5M": [1000000, 5000000],
        "> $5M": [5000000, Infinity],
      };
      const [min, max] = map[investmentRange] || [0, Infinity];

      result = result.filter((inv) => {
        const str = (inv.investmentRange || "").replace(/[$,K,M]/g, "");
        let val = parseFloat(str) || 0;
        if (str.includes("M")) val *= 1000000;
        if (str.includes("K")) val *= 1000;
        return val >= min && (max === Infinity || val <= max);
      });
    }

    // Locations
    if (locations.length > 0) {
      result = result.filter((inv) =>
        locations.some(loc => (inv.location || "").toLowerCase().includes(loc.toLowerCase()))
      );
    }

    setFiltered(result);
  }, [investors, search, focusAreas, investmentRange, locations]);

  const toggleFocus = (area) => {
    setFocusAreas(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    );
  };

  const toggleLocation = (loc) => {
    setLocations(prev =>
      prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-600 text-lg">Loading investors...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60">
      <Navbar />

      <div className="flex">
        <EntrepreneurSidebar />

        <div className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-8">

            {/* Filters Sidebar */}
            <aside className="lg:w-72 xl:w-80 bg-white rounded-xl border border-gray-200 shadow-sm p-6 h-fit lg:sticky lg:top-8">
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Filter size={20} className="text-indigo-600" />
                Filters
              </h2>

              {/* Investment Focus */}
              <div className="mb-8">
                <h3 className="font-medium text-gray-800 mb-3">Investment Focus</h3>
                {["FinTech", "CleanTech", "HealthTech", "AgTech", "SaaS", "AI", "E-commerce"].map(area => (
                  <label key={area} className="flex items-center gap-3 mb-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={focusAreas.includes(area)}
                      onChange={() => toggleFocus(area)}
                      className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-gray-700 text-[15px]">{area}</span>
                  </label>
                ))}
              </div>

              {/* Investment Range */}
              <div className="mb-8">
                <h3 className="font-medium text-gray-800 mb-3">Investment Range</h3>
                {["< $500K", "$500K - $1M", "$1M - $5M", "> $5M"].map(range => (
                  <label key={range} className="flex items-center gap-3 mb-3 cursor-pointer">
                    <input
                      type="radio"
                      name="investmentRange"
                      checked={investmentRange === range}
                      onChange={() => setInvestmentRange(range)}
                      className="w-5 h-5 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-gray-700 text-[15px]">{range}</span>
                  </label>
                ))}
              </div>

              {/* Location */}
              <div>
                <h3 className="font-medium text-gray-800 mb-3">Location</h3>
                {["San Francisco, CA", "New York, NY", "Boston, MA", "London, UK"].map(loc => (
                  <label key={loc} className="flex items-center gap-3 mb-3 cursor-pointer">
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  Find Investors
                </h1>
                <p className="text-gray-600 font-medium">
                  {filtered.length} {filtered.length === 1 ? "investor" : "investors"}
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative mb-8">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search investors by name, focus area, or location..."
                  className="w-full pl-12 pr-5 py-3.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm"
                />
              </div>

              {/* Results */}
              {filtered.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <p className="text-gray-600 text-lg">No investors match your filters.</p>
                  <p className="text-gray-500 mt-2">Try broadening your search criteria.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-6">
                  {filtered.map(investor => (
                    <div
                      key={investor._id}
                      className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:border-indigo-200/60 transition-all duration-300 group"
                    >
                      <div className="p-6">
                        {/* Investor Info */}
                        <div className="flex items-start gap-4 mb-5">
                          <div className="relative flex-shrink-0">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-sm">
                              {investor.name.charAt(0)}
                            </div>
                            <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-4 border-white"></span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-lg text-gray-900 group-hover:text-indigo-700 transition-colors truncate">
                              {investor.name}
                            </h3>
                            <p className="text-sm font-medium text-gray-700 mt-1">
                              {investor.company}
                            </p>

                            <div className="flex flex-wrap gap-2 mt-3">
                              {(investor.focus || "").split(",").map((tag, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full"
                                >
                                  {tag.trim()}
                                </span>
                              ))}
                              {investor.location && (
                                <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                                  {investor.location}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Bio / About */}
                        <p className="text-sm text-gray-600 mb-6 line-clamp-3 leading-relaxed">
                          {investor.about}
                        </p>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-5 mb-6 text-sm">
                          <div>
                            <p className="text-gray-500">Investment Range</p>
                            <p className="font-semibold text-gray-900 mt-0.5">
                              {investor.investmentRange}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Portfolio Size</p>
                            <p className="font-semibold text-gray-900 mt-0.5">
                              {investor.portfolioSize} companies
                            </p>
                          </div>
                        </div>

                        {/* Buttons */}
                        <div className="flex h-[45px] gap-3">
                          <button className="flex-1 flex items-center cursor-pointer justify-center gap-2 py-3 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition-all font-medium">
                            <MessageSquare size={18} />
                            Message
                          </button>
                          <Link
                            to={`/profile/${investor._id}`}
                            className="flex-1 flex items-center cursor-pointer justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all font-medium shadow-sm"
                          >
                            <Eye size={18} />
                            View Profile
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
      <Footer/>
    </div>
  );
}