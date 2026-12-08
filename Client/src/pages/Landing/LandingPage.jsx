import { lazy, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import HeroSection from "./HeroSection";
import DestinationsSection from "./DestinationsSection";
import FeaturesSection from "./FeaturesSection";
import HowItWorksSection from "./HowItWorksSection";
import FaqSection from "./FaqSection";
import FinalCtaSection from "./FinalCtaSection";
import Footer from "../../components/layout/Footer";
import LazyMount from "../../components/ui/LazyMount";
import { request } from "../../lib/authApi";

// The auth modal only exists after a click, and the fare chart pulls in all of
// recharts, so neither belongs in the first load.
const AuthModal = lazy(() => import("../../components/ui/AuthModal"));
const FarePreviewSection = lazy(() => import("./FarePreviewSection"));

export default function LandingPage() {
  const [authModal, setAuthModal] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // Render spins the API down when idle, so the first real request (usually a
  // login) pays a ~30-50s cold start. Ping /health as soon as anyone lands so
  // the instance is already awake by the time they sign in. Deferred to idle so
  // it never competes with the hero for bandwidth. Fire-and-forget: a failure
  // here is not the visitor's problem.
  useEffect(() => {
    const ping = () => {
      request("/health").catch(() => {});
    };

    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(ping, { timeout: 4000 });
      return () => window.cancelIdleCallback(handle);
    }

    const timer = window.setTimeout(ping, 2500);
    return () => window.clearTimeout(timer);
  }, []);

  // Warm the auth modal chunk once the page has settled, so opening it is
  // instant without paying for it on the critical path.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      import("../../components/ui/AuthModal").catch(() => {});
    }, 5000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const auth = searchParams.get("auth");
    if (auth === "login" || auth === "signup") {
      setAuthModal(auth);
      const next = new URLSearchParams(searchParams);
      next.delete("auth");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <div className="min-h-screen bg-[#F4F9FD]">
      <Navbar onOpenAuth={setAuthModal} />
      <main>
        <HeroSection onOpenAuth={setAuthModal} paused={Boolean(authModal)} />
        <DestinationsSection />
        <FeaturesSection />
        <HowItWorksSection paused={Boolean(authModal)} />
        <LazyMount minHeight={640}>
          <Suspense fallback={null}>
            <FarePreviewSection />
          </Suspense>
        </LazyMount>
        <FaqSection />
        <FinalCtaSection onOpenAuth={(tab) => setAuthModal(tab)} />
      </main>
      <Footer onOpenAuth={(tab) => setAuthModal(tab)} />

      {authModal && (
        <Suspense fallback={null}>
          <AuthModal defaultTab={authModal} onClose={() => setAuthModal(null)} />
        </Suspense>
      )}
    </div>
  );
}
