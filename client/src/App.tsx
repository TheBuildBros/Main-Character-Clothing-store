import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Redirect, Route, Switch, useLocation } from "wouter";
import { AdminGuard } from "./components/admin/AdminGuard";
import { AdminLayout } from "./components/admin/AdminLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import { StoreLayout, StoreProvider } from "./store/Storefront";

const Collections = lazy(() => import("./pages/Collections"));
const Product = lazy(() => import("./pages/Product"));
const Bag = lazy(() => import("./pages/Bag"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Account = lazy(() => import("./pages/Account"));
const Contacts = lazy(() => import("./pages/Contacts"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const ShippingPolicy = lazy(() => import("./pages/ShippingPolicy"));
const AddressPage = lazy(() => import("./pages/buy/AddressPage"));
const ConfirmPage = lazy(() => import("./pages/buy/ConfirmPage"));
const PaymentsPage = lazy(() => import("./pages/buy/PaymentsPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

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
const AdminCarousel = lazy(() => import("./pages/admin/AdminCarousel"));
const AdminCoinCarousel = lazy(
  () => import("./pages/admin/AdminCoinCarousel")
);
const AdminActivity = lazy(() => import("./pages/admin/AdminActivity"));

function StoreRouteFallback() {
  return (
    <div
      className="min-h-[55vh] flex items-center justify-center px-4 py-16"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3">
        <span
          className="w-7 h-7 rounded-full border-[3px] border-[#0057ff]/25 border-t-[#0057ff] animate-spin"
          aria-hidden="true"
        />
        <span className="font-display text-xs font-medium tracking-wider uppercase text-[var(--muted)]">
          Loading
        </span>
      </div>
    </div>
  );
}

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
            <Route path="/admin/carousel" component={AdminCarousel} />
            <Route path="/admin/coin-carousel" component={AdminCoinCarousel} />
            <Route path="/admin/homepage">{() => <Redirect to="/admin/coin-carousel" replace />}</Route>
            <Route path="/admin/activity" component={AdminActivity} />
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
      <Suspense fallback={<StoreRouteFallback />}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/collections" component={Collections} />
          <Route path="/shop/jersey">{() => <Redirect to="/collections" replace />}</Route>
          <Route path="/shop/jerseys">{() => <Redirect to="/collections" replace />}</Route>
          <Route path="/shop/:category" component={Collections} />
          <Route path="/limited/:tag" component={Collections} />
          <Route path="/contact">{() => <Redirect to="/contacts" replace />}</Route>
          <Route path="/contacts" component={Contacts} />
          <Route path="/refund-policy" component={RefundPolicy} />
          <Route path="/terms" component={Terms} />
          <Route path="/privacy" component={Privacy} />
          <Route path="/shipping-policy" component={ShippingPolicy} />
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
      </Suspense>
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
