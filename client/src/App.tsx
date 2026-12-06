import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { AdminGuard } from "./components/admin/AdminGuard";
import { AdminLayout } from "./components/admin/AdminLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import Account from "./pages/Account";
import Bag from "./pages/Bag";
import AddressPage from "./pages/buy/AddressPage";
import ConfirmPage from "./pages/buy/ConfirmPage";
import PaymentsPage from "./pages/buy/PaymentsPage";
import Collections from "./pages/Collections";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Product from "./pages/Product";
import Wishlist from "./pages/Wishlist";
import { StoreLayout, StoreProvider } from "./store/Storefront";

const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminSales = lazy(() => import("./pages/admin/AdminSales"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminProductForm = lazy(() => import("./pages/admin/AdminProductForm"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminOrderDetail = lazy(() => import("./pages/admin/AdminOrderDetail"));
const AdminCustomers = lazy(() => import("./pages/admin/AdminCustomers"));
const AdminCustomerDetail = lazy(
  () => import("./pages/admin/AdminCustomerDetail")
);
const AdminInventory = lazy(() => import("./pages/admin/AdminInventory"));
const AdminCollections = lazy(() => import("./pages/admin/AdminCollections"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

function AdminRouteFallback() {
  return (
    <div
      className="min-h-[40vh] flex items-center justify-center px-4 py-12"
      role="status"
      aria-live="polite"
    >
      <div className="glass-card px-8 py-8 text-center max-w-xs w-full flex flex-col items-center gap-3">
        <span
          className="w-7 h-7 rounded-full border-[3px] border-[#0057ff]/25 border-t-[#0057ff] animate-spin"
          aria-hidden="true"
        />
        <p className="font-display text-xs font-bold tracking-wider uppercase text-foreground m-0">
          Loading admin...
        </p>
      </div>
    </div>
  );
}

function AdminRoutes() {
  return (
    <AdminGuard>
      <AdminLayout>
        <Suspense fallback={<AdminRouteFallback />}>
          <Switch>
            <Route path="/admin" component={AdminSales} />
            <Route path="/admin/products" component={AdminProducts} />
            <Route path="/admin/products/new" component={AdminProductForm} />
            <Route path="/admin/products/:id" component={AdminProductForm} />
            <Route path="/admin/orders" component={AdminOrders} />
            <Route path="/admin/orders/:orderNumber" component={AdminOrderDetail} />
            <Route path="/admin/customers" component={AdminCustomers} />
            <Route path="/admin/customers/:id" component={AdminCustomerDetail} />
            <Route path="/admin/inventory" component={AdminInventory} />
            <Route path="/admin/collections" component={AdminCollections} />
            <Route path="/admin/settings" component={AdminSettings} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </AdminLayout>
    </AdminGuard>
  );
}

function Router() {
  const [location] = useLocation();

  if (location === "/admin/login" || location === "/admin/login/") {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <AdminLogin />
      </Suspense>
    );
  }

  if (location === "/admin" || location.startsWith("/admin/")) {
    return <AdminRoutes />;
  }

  return (
    <StoreLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/collections" component={Collections} />
        <Route path="/shop/:category" component={Collections} />
        <Route path="/limited/:tag" component={Collections} />
        <Route path="/contact" component={Contact} />
        <Route path="/bag" component={Bag} />
        <Route path="/address" component={AddressPage} />
        <Route path="/confirm" component={ConfirmPage} />
        <Route path="/payments" component={PaymentsPage} />
        <Route path="/wishlist" component={Wishlist} />
        <Route path="/account" component={Account} />
        <Route path="/product/:id" component={Product} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </StoreLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </StoreProvider>
    </ErrorBoundary>
  );
}
