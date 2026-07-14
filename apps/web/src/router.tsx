import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "/day/:date", element: <PlaceholderPage title="Daily Workspace" /> },
      { path: "/week/:weekKey", element: <PlaceholderPage title="Weekly Review" /> },
      { path: "/month/:monthKey", element: <PlaceholderPage title="Monthly Review" /> },
      { path: "/year/:year", element: <PlaceholderPage title="Yearly Review" /> },
      { path: "/settings", element: <PlaceholderPage title="Settings" /> }
    ]
  }
]);
