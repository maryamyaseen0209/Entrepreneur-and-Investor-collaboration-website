// components/Sidebar.jsx
import { NavLink } from "react-router-dom";
import {
  Home,
  DollarSign,
  Search,
  MessageSquare,
  Bell,
  Briefcase,
  Settings,
  HelpCircle,
} from "lucide-react";
import { useContext } from "react";
import { ProjectContext } from "../../context/context";


export default function EntrepreneurSidebar() {
    const {user } = useContext(ProjectContext);

    
const navItems = [
  { to: "/dashboard/entrepreneur", label: "Dashboard", icon: Home },
  { to: `/profile`, label: "My Startups", icon: DollarSign },
  { to: "/find-investors", label: "Find Investors", icon: Search },
  { to: "/entrepreneur-messages", label: "Messages", icon: MessageSquare },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/documents", label: "Documents", icon: Briefcase },
];

const settingsItems = [
  { to: "/edit-profile", label: "Settings", icon: Settings },
  { to: "/help", label: "Help & Support", icon: HelpCircle },
];
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:border-r lg:border-gray-200 lg:bg-white lg:shrink-0">
      <div className="flex-1 flex flex-col pb-2 overflow-y-auto">
        <nav className="mt-4 flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-gray-700 hover:bg-gray-50 hover:text-indigo-600"
                }`
              }
            >
              <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto px-3 py-4 border-t border-gray-200">
          {settingsItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex items-center px-3 py-2 text-sm font-medium text-gray-600 hover:text-indigo-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <item.icon className="mr-3 h-5 w-5" />
              {item.label}
            </NavLink>
          ))}

          <div className="mt-6 px-3">
            <p className="text-xs text-gray-500">Need assistance?</p>
            <a
              href="mailto:support@businessnexus.com"
              className="text-xs text-indigo-600 hover:underline mt-1 block"
            >
              Contact Support
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
