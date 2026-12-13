import { Link } from 'react-router-dom';
import { Plane, Mail, Phone, MapPin, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-950 text-gray-400 border-t border-gray-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2 text-white font-bold text-xl">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <Plane className="w-4 h-4 -rotate-45" />
              </div>
              <span className="text-white font-extrabold text-xl tracking-tight">
                Trip<span className="text-blue-500">Mate</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-gray-400">
              TripMate is an intelligent personalized trip-planning and booking platform. Pick curated holiday packages or customize your dream journey with AI-assisted itineraries and group expense splitting.
            </p>
            <div className="pt-1 flex items-center gap-2 text-xs text-gray-500">
              <span>Made with</span>
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>for explorers worldwide</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/destinations" className="hover:text-blue-400 transition-colors">
                  All Destinations
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-blue-400 transition-colors">
                  Ready-Made Packages
                </Link>
              </li>
              <li>
                <Link to="/trip-wizard" className="hover:text-blue-400 transition-colors">
                  AI Trip Wizard
                </Link>
              </li>
              <li>
                <Link to="/budget-planner" className="hover:text-blue-400 transition-colors">
                  Budget Planner & Group Split
                </Link>
              </li>
              <li>
                <Link to="/packages/compare" className="hover:text-blue-400 transition-colors">
                  Package Comparison
                </Link>
              </li>
            </ul>
          </div>

          {/* Travel Types */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Travel Types
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/trip-wizard?type=SOLO" className="hover:text-blue-400 transition-colors">
                  Solo Explorations
                </Link>
              </li>
              <li>
                <Link to="/trip-wizard?type=COUPLE" className="hover:text-blue-400 transition-colors">
                  Romantic Couple Escapes
                </Link>
              </li>
              <li>
                <Link to="/trip-wizard?type=GROUP" className="hover:text-blue-400 transition-colors">
                  Group Adventures & Shared Splits
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-blue-400 transition-colors">
                  My Bookings & Itineraries
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-blue-400 transition-colors">
                  Saved Destinations
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Contact & Support
            </h4>
            <ul className="space-y-3 text-xs">
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-500 shrink-0" />
                <span>support@tripmate.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>+91 (800) 123-4567</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>TripMate HQ, Innovation Park, Bangalore, India</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} TripMate Systems Inc. All rights reserved.</p>
          <div className="flex gap-6">
            <span className="text-gray-400">All prices in INR (₹)</span>
            <span>Secure 256-bit SSL</span>
            <span>Mock / Razorpay Payment Gateway</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
