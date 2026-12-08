import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/Landing/LandingPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import RouteFallback from "./components/ui/RouteFallback";
import "./styles/index.css";

// The landing page is the entry point, so it stays in the main chunk. Every
// other route is split out: a visitor who never leaves the landing page should
// not download the dashboard, the itinerary views or their charts.
const CatalogPage = lazy(() => import("./pages/Catalog/CatalogPage"));
const DashboardPage = lazy(() => import("./pages/Dashboard/DashboardPage"));
const MyBookingsPage = lazy(() => import("./pages/Bookings/MyBookingsPage"));
const TripPage = lazy(() => import("./pages/Trip/TripPage"));
const ProfilePage = lazy(() => import("./pages/Profile/ProfilePage"));
const ItineraryDetailPage = lazy(() => import("./pages/Itinerary/ItineraryDetailPage"));
const ShareItineraryPage = lazy(() => import("./pages/Itinerary/ShareItineraryPage"));
const GeneratingItineraryPage = lazy(
  () => import("./pages/Itinerary/GeneratingItineraryPage")
);
const TopPickItineraryPage = lazy(
  () => import("./pages/Catalog/TopPickItineraryPage")
);
const NotFoundPage = lazy(() => import("./pages/NotFound/NotFoundPage"));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Navigate to="/?auth=login" replace />} />
          <Route path="/signup" element={<Navigate to="/?auth=signup" replace />} />
          <Route path="/catalog" element={<Navigate to="/plan" replace />} />
          <Route path="/itinerary" element={<Navigate to="/plan" replace />} />
          <Route path="/share/:id" element={<ShareItineraryPage />} />
          <Route
            path="/plan"
            element={
              <ProtectedRoute>
                <CatalogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plan/pick/:slug"
            element={
              <ProtectedRoute>
                <TopPickItineraryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plan/itinerary/generating"
            element={
              <ProtectedRoute>
                <GeneratingItineraryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plan/itinerary/:id"
            element={
              <ProtectedRoute>
                <ItineraryDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plan/itinary/:id"
            element={
              <ProtectedRoute>
                <ItineraryDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plan/:id"
            element={
              <ProtectedRoute>
                <ItineraryDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trip/:id"
            element={
              <ProtectedRoute>
                <TripPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
