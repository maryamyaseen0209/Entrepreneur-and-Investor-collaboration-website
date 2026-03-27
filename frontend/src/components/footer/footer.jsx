// src/components/Footer.jsx
import { MessageSquare, Bell, HelpCircle, Mail, Globe, Twitter, Linkedin, Facebook } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 lg:gap-12">

          {/* Brand + Description */}
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-2xl shadow-md">
                B
              </div>
              <span className="text-2xl font-bold text-gray-900">Business Nexus</span>
            </div>
            <p className="text-gray-600 leading-relaxed max-w-xs">
              Connecting visionary entrepreneurs with serious investors — grow faster, together.
            </p>
            <div className="flex items-center gap-5 text-gray-500">
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <Globe size={20} />
              </a>
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <Twitter size={20} />
              </a>
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <Linkedin size={20} />
              </a>
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <Facebook size={20} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-gray-900 font-semibold text-lg mb-6">Platform</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/dashboard" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/my-portfolio" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  My Portfolio
                </Link>
              </li>
              <li>
                <Link to="/find-startups" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Find Startups
                </Link>
              </li>
              <li>
                <Link to="/messages" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Messages
                </Link>
              </li>
              <li>
                <Link to="/notifications" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Notifications
                </Link>
              </li>
              <li>
                <Link to="/deals" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Deals
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Contact */}
          <div>
            <h3 className="text-gray-900 font-semibold text-lg mb-6">Support</h3>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <HelpCircle size={18} className="text-indigo-600 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">Help & Support</p>
                  <a 
                    href="mailto:support@businessnexus.com" 
                    className="text-indigo-600 hover:text-indigo-700 transition-colors"
                  >
                    support@businessnexus.com
                  </a>
                </div>
              </li>
              <li className="text-gray-600">
                Available 24/7 for all users
              </li>
            </ul>
          </div>

          {/* Legal & Company */}
          <div>
            <h3 className="text-gray-900 font-semibold text-lg mb-6">Company</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/about" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-600 hover:text-indigo-600 transition-colors">
                  Contact Us
                </Link>
              </li>
              <li className="text-gray-600 mt-6 pt-4 border-t border-gray-200">
                © {new Date().getFullYear()} Business Nexus. All rights reserved.
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-gray-200 text-center text-sm text-gray-600">
          <p className="mb-2">
            Built with ❤️ for founders and investors worldwide
          </p>
          <p>
            Attock City, Punjab, Pakistan • 
            <a href="mailto:hello@businessnexus.com" className="text-indigo-600 hover:text-indigo-700 transition-colors ml-1">
              hello@businessnexus.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}