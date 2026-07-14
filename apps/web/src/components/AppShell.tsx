import { CalendarDays, Settings } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/", label: "Week" },
  { to: "/week/2026-W29", label: "Review" },
  { to: "/settings", label: "Settings" }
];

export function AppShell() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <CalendarDays size={18} />
          </span>
          <div>
            <strong>Schedule Manager</strong>
            <p>Local-first planning workspace</p>
          </div>
        </Link>
        <nav className="topnav" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? "nav-link nav-link--active" : "nav-link")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link className="icon-button" to="/settings" aria-label="Settings">
          <Settings size={18} />
        </Link>
      </header>
      <main className="page-wrap">
        <Outlet />
      </main>
    </div>
  );
}
