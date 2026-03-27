import { useState, useEffect, useContext } from "react";
import { Save, ArrowLeft, Upload } from "lucide-react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import InvestorSidebar from "../../components/Sidebar/InvestorsSidebar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import Footer from "../../components/footer/footer";

const API_BASE = "http://localhost:4009";

export default function EditProfile() {
  const { user } = useContext(ProjectContext);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Basic user fields
  const [name, setName] = useState(user?.name || "");
  const [role, setRole] = useState(user?.role || "");
  const email = user?.email || ""; // readonly

  // UserDetails fields
  const [companyName, setCompanyName] = useState("");
  const [about, setAbout] = useState("");
  const [overview, setOverview] = useState("");
  const [fund, setFund] = useState("");
  const [investment, setInvestment] = useState("");
  const [stage, setStage] = useState("");
  const [location, setLocation] = useState("");
  const [interests, setInterests] = useState("");

  const [detailsId, setDetailsId] = useState(null); // ← we will store real _id of UserDetails

  const userId = user?._id;

  useEffect(() => {
    if (!userId) {
      setError("No user logged in");
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get user details by user ID (correct endpoint)
        const res = await axios.get(`${API_BASE}/userDetails/user/${userId}`);

        const details = res.data;

        setDetailsId(details._id); // important!

        setCompanyName(details.companyName || "");
        setAbout(details.about || "");
        setOverview(details.overview || "");
        setFund(details.fund || "");
        setInvestment(details.investment || "");
        setStage(details.stage || "");
        setLocation(details.location || "");
        setInterests(details.interests || "");
      } catch (err) {
        console.error("Fetch error:", err);
        if (err.response?.status === 404) {
          // It's okay → user has no details yet → we'll create on save
          console.log("No details found yet → will create on save");
        } else {
          setError(err.response?.data || "Failed to load profile data");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId]);


  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };


  const handleSubmit = async (e) => {
  e.preventDefault();
  setSaving(true);
  setError(null);
  setSuccess(false);

  console.log("→ Submit clicked");
  console.log("Current userId:", userId);
  console.log("Current detailsId:", detailsId);
  console.log("Payload for UserDetails:", {
    user: userId,
    companyName,
    about,
    overview,
    fund,
    investment,
    stage,
    location,
    interests,
  });

  try {
    // 1. Update basic User
    console.log("→ Trying to update User ...");
    const userRes = await axios.put(`${API_BASE}/user/${user._id}`, {
      name,
      role,
    });
    console.log("User updated:", userRes.status, userRes.data);

    // 2. UserDetails
    const payload = {
      user: userId,
      companyName,
      about,
      overview,
      fund,
      investment,
      stage,
      location,
      interests,
    };

    let detailsRes;
    if (detailsId) {
      console.log("→ Updating existing UserDetails with ID:", detailsId);
      detailsRes = await axios.put(`${API_BASE}/userDetails/${detailsId}`, payload);
      console.log("Details updated:", detailsRes.status, detailsRes.data);
    } else {
      console.log("→ Creating new UserDetails");
      detailsRes = await axios.post(`${API_BASE}/userDetails`, payload);
      console.log("Details created:", detailsRes.status, detailsRes.data);
      setDetailsId(detailsRes.data._id);
    }

    setSuccess(true);
    console.log("→ Save successful!");

    setTimeout(() => {
      navigate("/profile");
    }, 1800);
  } catch (err) {
    console.error("SAVE FAILED:", err);
    console.error("Response:", err.response?.data);
    console.error("Status:", err.response?.status);
    setError(
      err.response?.data?.message ||
      err.response?.data ||
      err.message ||
      "Failed to save – check console"
    );
  } finally {
    setSaving(false);
  }
};

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-600">Loading profile...</div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="flex">
        {user?.role === "Entrepreneur" && <EntrepreneurSidebar />}
                {user?.role === "Investor" && <InvestorSidebar />}

        <div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={() => navigate("/profile")}
              className="p-2 rounded-full hover:bg-gray-200"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-2xl md:text-3xl font-bold">Edit Profile</h1>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl">
              Profile saved successfully! Redirecting...
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Avatar + Basic Info */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8">
              <div className="flex flex-col sm:flex-row sm:items-start gap-6">
                <div className="flex flex-col items-center gap-3">
                  <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-gray-100">
                    
                      <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-4xl font-bold">
                        {name?.charAt(0) || "?"}
                      </div>
                
                  </div>

                  <label className="cursor-pointer text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5">
                    <Upload size={16} />
                    Change photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                  </label>
                </div>

                <div className="flex-1 space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Maryam Ahmed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Email cannot be changed (contact support if needed)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Role / Type
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="Entrepreneur">
                        Entrepreneur / Founder
                      </option>
                      <option value="Investor">Investor</option>
                      <option value="Mentor">Mentor / Advisor</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Startup Details */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8 space-y-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Startup Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Company / Startup Name
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="TechWave AI"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="San Francisco, CA"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Funding Stage
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select stage</option>
                    <option value="Pre-seed">Pre-seed</option>
                    <option value="Seed">Seed</option>
                    <option value="Series A">Series A</option>
                    <option value="Series B">Series B</option>
                    <option value="Later">Later stage</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Interests / Focus Areas
                  </label>
                  <input
                    type="text"
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="FinTech, AI, Sustainability, HealthTech"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Comma separated (helps with recommendations)
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  About (short bio / tagline)
                </label>
                <textarea
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Building the future of AI-powered financial analytics..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Overview / Pitch Summary
                </label>
                <textarea
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  rows={5}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Detailed description of your startup, problem you solve, unique value..."
                />
              </div>
            </div>

            {/* Funding & Investment (optional - can expand later) */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8 space-y-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Funding Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Current / Target Funding Amount
                  </label>
                  <input
                    type="text"
                    value={fund}
                    onChange={(e) => setFund(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="$750K - $1.2M"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Looking for Investment
                  </label>
                  <input
                    type="text"
                    value={investment}
                    onChange={(e) => setInvestment(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Seed round • $500K–$1M"
                  />
                </div>
              </div>
            </div>
          </form>

         <div className="mt-10 flex justify-end">
              <button
            onClick={handleSubmit}
            disabled={saving}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-white transition-colors ${
              saving
                ? 'bg-green-400 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
            </div>
        </div>
      </div>
      <Footer/>
    </div>
  );
}
