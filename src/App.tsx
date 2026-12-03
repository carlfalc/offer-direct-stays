import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { NotificationsProvider } from "@/hooks/useNotifications";
import { TripProvider } from "@/contexts/TripContext";
import { BusinessProvider } from "@/contexts/BusinessContext";
import AuthenticatedLayout from "@/components/layout/AuthenticatedLayout";
import AdminLayout from "@/components/layout/AdminLayout";
import Index from "./pages/Index";
import Home from "./pages/Home";
import StayPage from "./pages/StayPage";
import PhotoCredits from "./pages/PhotoCredits";
import PublicLayout from "@/components/site/PublicLayout";
import FindAStayLanding from "./pages/FindAStayLanding";
import Auth from "./pages/Auth";
import Explore from "./pages/Explore";
import TravellerDashboard from "./pages/TravellerDashboard";
import AdminBilling from "./pages/AdminBilling";
import AdminConsole from "./pages/AdminConsole";
import OfferPayment from "./pages/OfferPayment";
import OfferConfirmed from "./pages/OfferConfirmed";
import BusinessClaim from "./pages/BusinessClaim";
import BusinessOnboarding from "./pages/BusinessOnboarding";
import BusinessOfferResponse from "./pages/BusinessOfferResponse";
import BusinessSettings from "./pages/BusinessSettings";
import GuestOffers from "./pages/GuestOffers";
import BusinessDashboard from "./pages/BusinessDashboard";
import BusinessPricing from "./pages/BusinessPricing";
import BusinessContent from "./pages/BusinessContent";
import BusinessPreview from "./pages/BusinessPreview";
import BusinessPayment from "./pages/BusinessPayment";
import BusinessRegister from "./pages/BusinessRegister";
import Messages from "./pages/FsMessages";
import Conversation from "./pages/FsConversation";
import Watchlist from "./pages/Watchlist";
import Trips from "./pages/Trips";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <NotificationsProvider>
      <BusinessProvider>
        <TripProvider>
          <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Home />} />
              <Route path="/brand" element={<FindAStayLanding />} />
              <Route path="/stay/:id" element={<StayPage />} />
              <Route path="/photo-credits" element={<PhotoCredits />} />
              <Route path="/new-era" element={<FindAStayLanding initialView="new-era" />} />
              <Route path="/faq" element={<FindAStayLanding initialView="faq" />} />
              <Route path="/home-old" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/business/register" element={<BusinessRegister />} />
              
              {/* Authenticated routes with shared layout */}
              <Route path="/dashboard" element={
                <AuthenticatedLayout>
                  <TravellerDashboard />
                </AuthenticatedLayout>
              } />
              {/* Search is public: browse first, sign in to make an offer */}
              <Route path="/explore" element={
                <PublicLayout>
                  <Explore />
                </PublicLayout>
              } />
              <Route path="/offers" element={
                <AuthenticatedLayout>
                  <GuestOffers />
                </AuthenticatedLayout>
              } />
              <Route path="/watchlist" element={
                <AuthenticatedLayout>
                  <Watchlist />
                </AuthenticatedLayout>
              } />
              <Route path="/trips" element={
                <AuthenticatedLayout>
                  <Trips />
                </AuthenticatedLayout>
              } />
              <Route path="/profile" element={
                <AuthenticatedLayout>
                  <Profile />
                </AuthenticatedLayout>
              } />
              <Route path="/messages" element={
                <AuthenticatedLayout>
                  <Messages />
                </AuthenticatedLayout>
              } />
              <Route path="/messages/:conversationId" element={
                <AuthenticatedLayout fullHeight>
                  <Conversation />
                </AuthenticatedLayout>
              } />
              <Route path="/offer-payment" element={
                <AuthenticatedLayout>
                  <OfferPayment />
                </AuthenticatedLayout>
              } />
              <Route path="/offer-confirmed" element={
                <AuthenticatedLayout>
                  <OfferConfirmed />
                </AuthenticatedLayout>
              } />
              
              {/* Business routes */}
              <Route path="/business/onboarding" element={
                <AuthenticatedLayout>
                  <BusinessOnboarding />
                </AuthenticatedLayout>
              } />
              <Route path="/business/claim" element={
                <AuthenticatedLayout>
                  <BusinessClaim />
                </AuthenticatedLayout>
              } />
              <Route path="/business/offers/:offerId" element={
                <AuthenticatedLayout>
                  <BusinessOfferResponse />
                </AuthenticatedLayout>
              } />
              <Route path="/business/dashboard" element={
                <AuthenticatedLayout>
                  <BusinessDashboard />
                </AuthenticatedLayout>
              } />
              <Route path="/business/pricing" element={
                <AuthenticatedLayout>
                  <BusinessPricing />
                </AuthenticatedLayout>
              } />
              <Route path="/business/content" element={
                <AuthenticatedLayout>
                  <BusinessContent />
                </AuthenticatedLayout>
              } />
              <Route path="/business/preview" element={
                <AuthenticatedLayout>
                  <BusinessPreview />
                </AuthenticatedLayout>
              } />
              <Route path="/business/payment" element={
                <AuthenticatedLayout>
                  <BusinessPayment />
                </AuthenticatedLayout>
              } />
              <Route path="/business/settings" element={
                <AuthenticatedLayout>
                  <BusinessSettings />
                </AuthenticatedLayout>
              } />
              
              {/* Admin routes */}
              <Route path="/admin/console" element={
                <AdminLayout>
                  <AdminConsole />
                </AdminLayout>
              } />
              <Route path="/admin/billing" element={
                <AdminLayout>
                  <AdminBilling />
                </AdminLayout>
              } />
              
              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </TripProvider>
      </BusinessProvider>
      </NotificationsProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
