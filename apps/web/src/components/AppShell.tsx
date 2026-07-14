import { format } from "date-fns";
import { CalendarDays, CalendarRange, Home, Languages, Settings, Target } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useI18n } from "../i18n";
import { Button, ToastProvider } from "./ui";

const todayKey = format(new Date(), "yyyy-MM-dd");
const year = new Date().getFullYear();
const monthKey = todayKey.slice(0, 7);

export function AppShell() {
  const { locale, t, toggleLocale } = useI18n();
  const navItems = [
    { to: "/", label: t("nav.week"), icon: <Home size={16} /> },
    { to: `/day/${todayKey}`, label: t("nav.today"), icon: <CalendarDays size={16} /> },
    { to: `/month/${monthKey}`, label: t("nav.month"), icon: <CalendarRange size={16} /> },
    { to: `/year/${year}`, label: t("nav.year"), icon: <Target size={16} /> }
  ];

  return (
    <ToastProvider dismissLabel={t("common.dismiss")}>
      <div className="app-shell">
        <header className="topbar">
          <Link className="brand" to="/">
            <span className="brand-mark">
              <CalendarDays size={18} />
            </span>
            <div>
              <strong>{t("app.brand.name")}</strong>
              <p>{t("app.brand.subtitle")}</p>
            </div>
          </Link>
          <nav className="topnav" aria-label={t("nav.primary")}>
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
            <Button
              variant="secondary"
              size="sm"
              className="locale-switch"
              icon={<Languages size={16} />}
              aria-label={t("nav.switchLanguage")}
              onClick={toggleLocale}
            >
              {locale === "zh" ? "EN" : "中文"}
            </Button>
            <Link className="icon-button" to="/settings" aria-label={t("nav.settings")}>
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
