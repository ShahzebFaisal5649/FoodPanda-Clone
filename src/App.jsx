import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { NotFoundPage } from './shared/components/NotFoundPage';
import { ThemeProvider } from './app/providers/ThemeProvider';
import { QueryProvider } from './app/providers/QueryProvider';
import { ErrorBoundary } from './app/providers/ErrorBoundary';
import { MainLayout } from './shared/components/MainLayout';
import { AdminGuard } from './app/guards/AdminGuard';
import { AuthGuard } from './app/guards/AuthGuard';
import { LoadingSpinner } from './shared/components/LoadingSpinner';
import { SeedInitializer } from './shared/components/SeedInitializer';

// Lazy-loaded customer pages
const RestaurantListPage = lazy(() =>
  import('./features/restaurants/RestaurantListPage').then(m => ({ default: m.RestaurantListPage }))
);
const RestaurantDetailPage = lazy(() =>
  import('./features/restaurant-detail/RestaurantDetailPage').then(m => ({ default: m.RestaurantDetailPage }))
);
const LoginPage = lazy(() =>
  import('./features/auth/LoginPage').then(m => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('./features/auth/SignupPage').then(m => ({ default: m.SignupPage }))
);
const FavoritesPage = lazy(() =>
  import('./features/favorites/FavoritesPage').then(m => ({ default: m.FavoritesPage }))
);
const CheckoutPage = lazy(() =>
  import('./features/checkout/CheckoutPage').then(m => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./features/order-tracking/OrderConfirmationPage').then(m => ({ default: m.OrderConfirmationPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./features/order-tracking/OrderTrackingPage').then(m => ({ default: m.OrderTrackingPage }))
);
const OrderHistoryPage = lazy(() =>
  import('./features/order-tracking/OrderHistoryPage').then(m => ({ default: m.OrderHistoryPage }))
);
const PickupPage = lazy(() =>
  import('./features/restaurants/PickupPage').then(m => ({ default: m.PickupPage }))
);
const PantryPage = lazy(() =>
  import('./features/pantry/PantryPage').then(m => ({ default: m.PantryPage }))
);
const ShopsPage = lazy(() =>
  import('./features/shops/ShopsPage').then(m => ({ default: m.ShopsPage }))
);
const ShopDetailPage = lazy(() =>
  import('./features/shops/ShopDetailPage').then(m => ({ default: m.default }))
);

// Lazy-loaded admin pages
const AdminLayout = lazy(() =>
  import('./features/admin/AdminLayout').then(m => ({ default: m.AdminLayout }))
);
const AdminDashboard = lazy(() =>
  import('./features/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard }))
);
const RestaurantsAdmin = lazy(() =>
  import('./features/admin/RestaurantsAdmin').then(m => ({ default: m.RestaurantsAdmin }))
);
const MenuItemsAdmin = lazy(() =>
  import('./features/admin/MenuItemsAdmin').then(m => ({ default: m.MenuItemsAdmin }))
);
const PromoCodesAdmin = lazy(() =>
  import('./features/admin/PromoCodesAdmin').then(m => ({ default: m.PromoCodesAdmin }))
);
const OrdersAdmin = lazy(() =>
  import('./features/admin/OrdersAdmin').then(m => ({ default: m.OrdersAdmin }))
);
const UsersAdmin = lazy(() =>
  import('./features/admin/UsersAdmin').then(m => ({ default: m.UsersAdmin }))
);

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <ThemeProvider>
          <BrowserRouter>
            <SeedInitializer>
            <Toaster
              position="bottom-center"
              toastOptions={{
                duration: 3500,
                style: {
                  fontFamily: 'Instrument Sans, sans-serif',
                  fontSize: '14px',
                  borderRadius: '10px',
                  padding: '12px 16px',
                },
                success: {
                  iconTheme: { primary: '#B03A18', secondary: '#fff' },
                },
              }}
            />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Customer routes */}
                <Route element={<MainLayout />}>
                  <Route path="/" element={<RestaurantListPage />} />
                  <Route path="/pickup" element={<PickupPage />} />
                  <Route path="/pantry" element={<PantryPage />} />
                  <Route path="/shops" element={<ShopsPage />} />
                  <Route path="/shops/:id" element={<ShopDetailPage />} />
                  <Route path="/restaurant/:id" element={<RestaurantDetailPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route
                    path="/favorites"
                    element={<AuthGuard><FavoritesPage /></AuthGuard>}
                  />
                  <Route
                    path="/checkout"
                    element={<AuthGuard><CheckoutPage /></AuthGuard>}
                  />
                  <Route
                    path="/order-confirmation/:id"
                    element={<AuthGuard><OrderConfirmationPage /></AuthGuard>}
                  />
                  <Route
                    path="/order-tracking/:id"
                    element={<AuthGuard><OrderTrackingPage /></AuthGuard>}
                  />
                  <Route
                    path="/orders"
                    element={<AuthGuard><OrderHistoryPage /></AuthGuard>}
                  />
                </Route>

                {/* Admin routes */}
                <Route
                  path="/admin"
                  element={<AdminGuard><AdminLayout /></AdminGuard>}
                >
                  <Route index element={<AdminDashboard />} />
                  <Route path="restaurants" element={<RestaurantsAdmin />} />
                  <Route path="menu-items" element={<MenuItemsAdmin />} />
                  <Route path="promo-codes" element={<PromoCodesAdmin />} />
                  <Route path="orders" element={<OrdersAdmin />} />
                  <Route path="users" element={<UsersAdmin />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            </SeedInitializer>
          </BrowserRouter>
        </ThemeProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}

export default App;
