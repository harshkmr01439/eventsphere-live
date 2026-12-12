import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarHeart,
  Compass,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  Sun,
  Moon,
  Ticket,
  UserCheck,
  X,
  PlusCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, logout, lockOrganiserPortal, theme, toggleTheme } = useApp();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const isOrganiser = user.role === 'Organiser';

  const navLinks = isOrganiser
    ? [
        { to: '/organiser', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/organiser/events/new', label: 'Create Event', icon: PlusCircle },
        { to: '/organiser/check-in', label: 'Check-In', icon: QrCode },
      ]
    : [
        { to: '/events', label: 'Explore Events', icon: Compass },
        { to: '/my-registrations', label: 'My Registrations', icon: Ticket },
      ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
      isActive
        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
        : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/85 backdrop-blur-xl shadow-sm shadow-slate-200/40 dark:shadow-none">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            to={isOrganiser ? '/organiser' : '/events'}
            className="flex items-center gap-2.5 group"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-md shadow-indigo-500/30 transition-transform group-hover:scale-105">
              <CalendarHeart className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Event
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
                Sphere
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={linkClass}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle dark mode"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 text-amber-400" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          <NotificationBell />

          <div className="hidden sm:flex items-center gap-3 border-l border-slate-200/80 pl-3.5">
            <div className="text-right">
              <p className="text-sm font-bold text-slate-900 leading-tight">
                {user.name}
              </p>
              <p className="text-xs text-slate-500 leading-tight">{user.email}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${
                isOrganiser
                  ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-purple-500/25'
                  : 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-indigo-500/25'
              }`}
            >
              {isOrganiser ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )}
              {user.role}
            </span>
          </div>

          {isOrganiser && user.organiserVerified && (
            <button
              type="button"
              onClick={lockOrganiserPortal}
              title="Lock Organiser Portal"
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition-all"
            >
              <Lock className="h-3.5 w-3.5" />
              Lock
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl px-4 py-3 space-y-2">
          <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50/60 border border-slate-200/60 p-3">
            <div>
              <p className="text-sm font-bold text-slate-900">{user.name}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isOrganiser
                  ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white'
                  : 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white'
              }`}
            >
              {user.role}
            </span>
          </div>

          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={linkClass}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
