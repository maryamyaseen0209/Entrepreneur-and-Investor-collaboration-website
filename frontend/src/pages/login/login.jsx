import { useContext, useState, useEffect } from 'react';
import { ProjectContext } from '../../context/context';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { handleLogin, handleSignup, isLogin } = useContext(ProjectContext);
  const navigate = useNavigate();
  
  // State variables
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [userType, setUserType] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // ✅ FIX: UseEffect mein redirect karo, direct render mein nahi
  useEffect(() => {
    if (isLogin) {
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user?.role === 'entrepreneur' || user?.role === 'Entrepreneur') {
            navigate('/dashboard/entrepreneur');
          } else if (user?.role === 'investor' || user?.role === 'Investor') {
            navigate('/dashboard/investor');
          } else {
            navigate('/dashboard');
          }
        } catch (err) {
          console.error('Error parsing user:', err);
        }
      }
    }
  }, [isLogin, navigate]);

  // Function to redirect based on user role
  const redirectBasedOnRole = (user) => {
    if (user?.role === 'entrepreneur' || user?.role === 'Entrepreneur') {
      navigate('/dashboard/entrepreneur');
    } else if (user?.role === 'investor' || user?.role === 'Investor') {
      navigate('/dashboard/investor');
    } else {
      navigate('/dashboard');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let userData;
      
      if (isLoginMode) {
        // Login
        userData = await handleLogin({ email, password });
        console.log('Login successful:', userData);
      } else {
        // Signup
        if (!userType) {
          setError('Please select your role');
          setLoading(false);
          return;
        }
        
        userData = await handleSignup({
          name,
          email,
          password,
          role: userType
        });
        console.log('Signup successful:', userData);
      }
      
      // ✅ FIX: Navigation handleLogin/handleSignup functions mein nahi, yahan handle karo
      // Check session storage for user data
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        redirectBasedOnRole(user);
      }
      
    } catch (error) {
      console.error("Authentication error:", error);
      setError(error.response?.data?.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ FIX: Remove the if(isLogin) block from render
  // Loading state show karo agar already logged in hai
  if (isLogin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
        {/* HEADER */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-2xl font-bold mb-4">
            BN
          </div>
          <h2 className="text-3xl font-bold text-gray-900">
            {isLoginMode ? "Welcome Back" : "Create Account"}
          </h2>
          <p className="text-gray-600 mt-2">
            {isLoginMode ? "Sign in to continue" : "Choose your role to get started"}
          </p>
        </div>

        {/* ROLE SELECTION – only for signup */}
        {!isLoginMode && (
          <div className="grid grid-cols-2 gap-4 mb-6">
            <UserTypeButton
              icon="💼"
              label="Entrepreneur"
              active={userType === "Entrepreneur"}
              onClick={() => setUserType("Entrepreneur")}
            />
            <UserTypeButton
              icon="📈"
              label="Investor"
              active={userType === "Investor"}
              onClick={() => setUserType("Investor")}
            />
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-center text-sm">
            {error}
          </div>
        )}

        {/* FORM */}
        <form className="space-y-5" onSubmit={handleSubmit}>
          {!isLoginMode && (
            <Input
              label="Full Name"
              type="text"
              placeholder="Your Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          <Input
            label="Email Address"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            type="submit"
            disabled={(!isLoginMode && !userType) || loading}
            className={`w-full py-3 rounded-lg font-medium text-lg transition ${
              (!isLoginMode && !userType) || loading
                ? "bg-gray-300 cursor-not-allowed text-gray-500"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-2 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Processing...
              </span>
            ) : (
              isLoginMode ? "Sign In" : "Create Account"
            )}
          </button>
        </form>

        {/* TOGGLE */}
        <p className="mt-6 text-center text-sm text-gray-600">
          {isLoginMode ? "Don't have an account?" : "Already have an account?"}
          <button
            type="button"
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setUserType(null);
              setError("");
              setName("");
              setEmail("");
              setPassword("");
            }}
            className="ml-1 text-indigo-600 font-medium hover:text-indigo-800"
          >
            {isLoginMode ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}

// ── Component definitions ────────────────────────────────────────

function UserTypeButton({ icon, label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`py-4 rounded-xl border-2 flex flex-col items-center gap-1 font-medium transition w-full
        ${active
          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
          : "border-gray-200 hover:border-indigo-500"}`}
    >
      <span className="text-3xl">{icon}</span>
      {label}
    </button>
  );
}

function Input({ label, type, placeholder, value, onChange }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
      />
    </div>
  );
}