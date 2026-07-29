import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Music4, LayoutDashboard, Mic2, Library, History, LogOut, Menu, X, ShieldCheck, Piano } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const baseLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/identify", label: "Identify Raga", icon: Mic2 },
  { to: "/keyboard", label: "Swara Keyboard", icon: Piano },
  { to: "/ragas", label: "Raga Dataset", icon: Library },
  { to: "/history", label: "History", icon: History },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const links = user?.is_admin
    ? [...baseLinks, { to: "/admin", label: "Admin", icon: ShieldCheck }]
    : baseLinks;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-gold-500/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-lg shadow-gold-500/20 group-hover:scale-105 transition-transform">
              <Music4 size={18} className="text-maroon-950" />
            </div>
            <span className="font-display text-xl gold-text font-bold tracking-wide">
              RagaVani
            </span>
          </Link>

          {user && (
            <div className="hidden md:flex items-center gap-1">
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-gold-500/15 text-gold-300"
                        : "text-white/70 hover:text-gold-300 hover:bg-white/5"
                    }`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            </div>
          )}

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm text-white/60">
                  Namaste, <span className="text-gold-300 font-medium">{user.username}</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-white/70 hover:text-maroon-500 hover:bg-white/5 transition-colors"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-white/80 hover:text-gold-300 px-3 py-2">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm px-4 py-2 rounded-lg">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button className="md:hidden text-white/80" onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden glass-panel border-t border-gold-500/10 px-4 py-3 space-y-1 fade-in">
          {user ? (
            <>
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? "bg-gold-500/15 text-gold-300" : "text-white/70"
                    }`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
              <button
                onClick={handleLogout}
                className="w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-maroon-500"
              >
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-sm text-white/80">
                Login
              </Link>
              <Link to="/register" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-sm text-gold-300 font-medium">
                Get Started
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
