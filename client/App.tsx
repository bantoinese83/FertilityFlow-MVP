import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import MainLayout from "@/components/layouts/MainLayout";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import PatientDashboard from "./pages/PatientDashboard";
import ProviderDashboard from "./pages/ProviderDashboard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<MainLayout />}>
              <Route index element={<main id="main-content"><Index /></main>} />
              <Route
                path="patient-dashboard"
                element={
                  <ProtectedRoute requiredRole="patient">
                    <main id="main-content"><PatientDashboard /></main>
                  </ProtectedRoute>
                }
              />
              <Route
                path="provider-dashboard"
                element={
                  <ProtectedRoute requiredRole="provider">
                    <main id="main-content"><ProviderDashboard /></main>
                  </ProtectedRoute>
                }
              />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<main id="main-content"><NotFound /></main>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

// Get the root container element
const container = document.getElementById("root");

if (!container) {
  throw new Error("Failed to find the root element with id 'root'");
}

// Ensure we have a proper container element
if (!(container instanceof HTMLElement)) {
  throw new Error("Root element is not a valid HTMLElement");
}

// Create root and render app
const root = createRoot(container);
root.render(<App />);
