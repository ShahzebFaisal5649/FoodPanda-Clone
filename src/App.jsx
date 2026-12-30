import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { NotFoundPage } from './shared/components/NotFoundPage';
import { ThemeProvider } from './app/providers/ThemeProvider';
import { QueryProvider } from './app/providers/QueryProvider';
import { ErrorBoundary } from './app/providers/ErrorBoundary';
import { MainLayout } from './shared/components/MainLayout';
import { AuthGuard } from './app/guards/AuthGuard';
import { LoadingSpinner } from './shared/components/LoadingSpinner';
import { useAuthStore } from './features/auth/store/useAuthStore';
import { syncAccount } from './features/auth/session';

const page = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const LandingPage = page(() => import('./features/landing/LandingPage'), 'LandingPage');
const RestaurantListPage = page(() => import('./features/restaurants/RestaurantListPage'), 'RestaurantListPage');
const RestaurantDetailPage = page(() => import('./features/restaurant-detail/RestaurantDetailPage'), 'RestaurantDetailPage');
const LoginPage = page(() => import('./features/auth/LoginPage'), 'LoginPage');
const SignupPage = page(() => import('./features/auth/SignupPage'), 'SignupPage');
const ForgotPage = page(() => import('./features/auth/ForgotPage'), 'ForgotPage');
const FavoritesPage = page(() => import('./features/favorites/FavoritesPage'), 'FavoritesPage');
const CheckoutPage = page(() => import('./features/checkout/CheckoutPage'), 'CheckoutPage');
const OrderConfirmationPage = page(() => import('./features/order-tracking/OrderConfirmationPage'), 'OrderConfirmationPage');
const OrderTrackingPage = page(() => import('./features/order-tracking/OrderTrackingPage'), 'OrderTrackingPage');
const OrderHistoryPage = page(() => import('./features/order-tracking/OrderHistoryPage'), 'OrderHistoryPage');
const PickupPage = page(() => import('./features/restaurants/PickupPage'), 'PickupPage');
const PantryPage = page(() => import('./features/pantry/PantryPage'), 'PantryPage');
const ShopsPage = page(() => import('./features/shops/ShopsPage'), 'ShopsPage');
const ShopDetailPage = page(() => import('./features/shops/ShopDetailPage'), 'ShopDetailPage');
const GroupStartPage = page(() => import('./features/group/GroupPage'), 'GroupStartPage');
const GroupPage = page(() => import('./features/group/GroupPage'), 'GroupPage');
const RewardsPage = page(() => import('./features/rewards/RewardsPage'), 'RewardsPage');
const HelpPage = page(() => import('./features/help/HelpPage'), 'HelpPage');
const InsightsAdmin = page(() => import('./features/admin/InsightsAdmin'), 'InsightsAdmin');
const SupportAdmin = page(() => import('./features/admin/SupportAdmin'), 'SupportAdmin');
const AccountPage = page(() => import('./features/account/AccountPage'), 'AccountPage');
const AdminLayout = page(() => import('./features/admin/AdminLayout'), 'AdminLayout');
const AdminDashboard = page(() => import('./features/admin/AdminDashboard'), 'AdminDashboard');
const RestaurantsAdmin = page(() => import('./features/admin/RestaurantsAdmin'), 'RestaurantsAdmin');
const MenuItemsAdmin = page(() => import('./features/admin/MenuItemsAdmin'), 'MenuItemsAdmin');
const PromoCodesAdmin = page(() => import('./features/admin/PromoCodesAdmin'), 'PromoCodesAdmin');
const OrdersAdmin = page(() => import('./features/admin/OrdersAdmin'), 'OrdersAdmin');
const ReviewsAdmin = page(() => import('./features/admin/ReviewsAdmin'), 'ReviewsAdmin');
const UsersAdmin = page(() => import('./features/admin/UsersAdmin'), 'UsersAdmin');

const loader = (
  <div className="min-h-[70vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>
);

// Older links to the home page carried the search; send them to the list.
function Home() {
  const [params] = useSearchParams();
  return params.get('q') ? <Navigate to={`/restaurants?q=${encodeURIComponent(params.get('q'))}`} replace /> : <LandingPage />;
}

const signedIn = (el) => <AuthGuard>{el}</AuthGuard>;

function App() {
  const load = useAuthStore((s) => s.load);
  useEffect(() => {
    load().then(() => syncAccount(useAuthStore.getState().user)).catch(() => {});
  }, [load]);

  return (
    <ErrorBoundary>
      <QueryProvider>
        <ThemeProvider>
          <BrowserRouter>
            <Toaster position="bottom-center" containerClassName="toasts" toastOptions={{
              duration: 3500,
              style: { fontFamily: 'Figtree, sans-serif', fontSize: '14px', borderRadius: '10px', padding: '12px 16px' },
              success: { iconTheme: { primary: '#D7263D', secondary: '#fff' } },
            }} />
            <Suspense fallback={loader}>
              <Routes>
                <Route element={<MainLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/restaurants" element={<RestaurantListPage />} />
                  <Route path="/pickup" element={<PickupPage />} />
                  <Route path="/pantry" element={<PantryPage />} />
                  <Route path="/shops" element={<ShopsPage />} />
                  <Route path="/shops/:id" element={<ShopDetailPage />} />
                  <Route path="/restaurant/:id" element={<RestaurantDetailPage />} />
                  <Route path="/group" element={<GroupStartPage />} />
                  <Route path="/group/:code" element={signedIn(<GroupPage />)} />
                  <Route path="/rewards" element={signedIn(<RewardsPage />)} />
                  <Route path="/help" element={signedIn(<HelpPage />)} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/forgot" element={<ForgotPage />} />
                  <Route path="/favorites" element={signedIn(<FavoritesPage />)} />
                  <Route path="/checkout" element={signedIn(<CheckoutPage />)} />
                  <Route path="/order-confirmation/:id" element={signedIn(<OrderConfirmationPage />)} />
                  <Route path="/order-tracking/:id" element={signedIn(<OrderTrackingPage />)} />
                  <Route path="/orders" element={signedIn(<OrderHistoryPage />)} />
                  <Route path="/account" element={signedIn(<AccountPage />)} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
                <Route path="/admin" element={<AuthGuard staff><AdminLayout /></AuthGuard>}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="restaurants" element={<RestaurantsAdmin />} />
                  <Route path="menu-items" element={<MenuItemsAdmin />} />
                  <Route path="orders" element={<OrdersAdmin />} />
                  <Route path="insights" element={<InsightsAdmin />} />
                  <Route path="support" element={<SupportAdmin />} />
                  <Route path="reviews" element={<ReviewsAdmin />} />
                  <Route path="promo-codes" element={<PromoCodesAdmin />} />
                  <Route path="users" element={<UsersAdmin />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ThemeProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}

export default App;
