import { CalendarDays, CalendarRange, Home, Settings, Target } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { ToastProvider } from "./ui";

const todayKey = new Date().toISOString().slice(0, 10);
const year = new Date().getFullYear();
const monthKey = todayKey.slice(0, 7);

const navItems = [
  { to: "/", label: "Week", icon: <Home size={16} /> },
  { to: `/day/${todayKey}`, label: "Today", icon: <CalendarDays size={16} /> },
  { to: `/month/${monthKey}`, label: "Month", icon: <CalendarRange size={16} /> },
  { to: `/year/${year}`, label: "Year", icon: <Target size={16} /> }
];

export function AppShell() {
  return (
    <ToastProvider>
      <div className="app-shell">
        <header className="topbar">
          <Link className="brand" to="/">
            <span className="brand-mark">
              <CalendarDays size={18} />
            </span>
            <div>
              <strong>Schedule Manager</strong>
              <p>Local planning workspace</p>
            </div>
          </Link>
          <nav className="topnav" aria-label="Primary">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? "nav-link nav-link--active" : "nav-link")}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <Link className="icon-button" to="/settings" aria-label="Settings">
              <Settings size={18} />
            </Link>
          </div>
        </header>
        <main className="page-wrap">
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  );
}
