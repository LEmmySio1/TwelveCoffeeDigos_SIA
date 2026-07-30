import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Index from "./pages/Index";
import PlaceOrder from "./pages/PlaceOrder";
import Restock from "./pages/Restock";
import Orders from "./pages/Orders";
import Finance from "./pages/Finance";
import ManageUsers from "./pages/ManageUsers";
import AuditLog from "./pages/AuditLog";
import InventoryAdjustments from "./pages/InventoryAdjustments";
import ManageDrinks from "./pages/ManageDrinks";
import Notifications from "./pages/Notifications";
import IngredientLog from "./pages/IngredientLog";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }>
              <Route path="/" element={<Index />} />
              <Route path="/place-order" element={<PlaceOrder />} />
              <Route path="/restock" element={
                <ProtectedRoute requireAdmin>
                  <Restock />
                </ProtectedRoute>
              } />
              <Route path="/inventory-adjustments" element={<InventoryAdjustments />} />
              <Route path="/manage-drinks" element={
                <ProtectedRoute requireAdmin>
                  <ManageDrinks />
                </ProtectedRoute>
              } />
              <Route path="/orders" element={<Orders />} />
              <Route path="/finance" element={
                <ProtectedRoute requireAdmin>
                  <Finance />
                </ProtectedRoute>
              } />
              <Route path="/manage-users" element={
                <ProtectedRoute requireAdmin>
                  <ManageUsers />
                </ProtectedRoute>
              } />
              <Route path="/audit-log" element={
                <ProtectedRoute requireAdmin>
                  <AuditLog />
                </ProtectedRoute>
              } />
              <Route path="/notifications" element={
                <ProtectedRoute requireAdmin>
                  <Notifications />
                </ProtectedRoute>
              } />
              <Route path="/ingredient-log" element={<IngredientLog />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
