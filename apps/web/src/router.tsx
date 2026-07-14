import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { WeekPage } from "./pages/WeekPage";
import { DayPage } from "./pages/DayPage";
import { MonthPage } from "./pages/MonthPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SettingsPage } from "./pages/SettingsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <WeekPage /> },
      { path: "/day/:date", element: <DayPage /> },
      { path: "/week/:weekKey", element: <ReviewPage scope="week" /> },
      { path: "/month/:monthKey", element: <MonthPage /> },
      { path: "/year/:year", element: <ReviewPage scope="year" /> },
      { path: "/settings", element: <SettingsPage /> }
    ]
  }
]);
