import { Route, Routes } from "react-router-dom";
import { ContextProvider, ProjectContext } from "./context/context";
import LoginPage from "./pages/login/login";
import EntrepreneurDashboard from "./pages/homepage/entrepreneurerDashboard";
import InvestorDashboard from "./pages/homepage/investorDashboard";
import EditProfile from "./pages/edit-profile/edit-profle";
import FindStartups from "./pages/findStartups/find-startups";
import InvestmentDeals from "./pages/Deals/deal";
import FindInvestors from "./pages/findStartups/find-investors";
import Calender from "./pages/Calendar/calendar";
import Documents from "./pages/Documents/documents";
import Notifications from "./pages/Notification-Page/notifications";
import UserProfile from "./pages/profile/UserProfle";
import StartupProfile from "./pages/profile/Startup-profile";
import InvestorMessage from "./pages/Messages/InvestorMessages";
import EntrepreneurerMessage from "./pages/Messages/entrepreneurMessage";
import DashboardRedirect from "./components/dashboard-redirect/dashboardRedirect";
// import InvestmentDeals from './pages/login/Deals/deal'

function App() {
  return (
    <ContextProvider>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardRedirect />} />

        <Route
          path="/dashboard/entrepreneur"
          element={<EntrepreneurDashboard />}
        />
        <Route path="/dashboard/investor" element={<InvestorDashboard />} />
        <Route path="/profile/:id" element={<StartupProfile />} />
        <Route path="/profile" element={<UserProfile />} />
        <Route path="/edit-profile" element={<EditProfile />} />
        <Route path="/find-startups" element={<FindStartups />} />
        <Route path="/find-investors" element={<FindInvestors />} />
        <Route path="/deals" element={<InvestmentDeals />} />
        <Route path="/calendar" element={<Calender />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/investor-messages" element={<InvestorMessage />} />
        <Route
          path="/entrepreneur-messages"
          element={<EntrepreneurerMessage />}
        />
        <Route path="/notifications" element={<Notifications />} />
      </Routes>
    </ContextProvider>
  );
}

export default App;
