# 🐼 foodpanda Clone — Internal Skills Demonstration

A frontend-only clone of foodpanda.pk built using React, Tailwind CSS (v4), Zustand, TanStack Query, and Dexie.js (IndexedDB). This project serves as an internal, unpublished skills demonstration, matching the real site's styling, interactions, and responsive layouts across desktop and mobile.

---

## 🚀 Tech Stack & Core Libraries

- **Framework**: React 19 (JSX) + Vite 8
- **Styling**: Tailwind CSS v4 (using `@tailwindcss/vite` configuration) + custom CSS custom properties (in `index.css`)
- **Global Client State**: Zustand (stores for `cart`, `favorites`, `location`, `auth`)
- **Persistence Layer**: Dexie.js (IndexedDB) for mocking a local database backend (users, restaurants, menu items, orders, reviews, and promo codes)
- **Data Fetching/Caching**: TanStack Query (React Query v5) for simulated API query and mutation lifecycles
- **Theme/Dark Mode**: React Context API for lightweight theme state

---

## 🧪 Demo Credentials

To test both customer and admin experiences, use the following preset accounts:

### 👤 Customer Account
- **Email**: `ahmed@example.com`
- **Password**: `test123`

### 🛡️ Admin Account
- **Email**: `admin@foodpanda.demo`
- **Password**: `admin123`
*Unlocks the fully featured `/admin` dashboard panel (managing orders, menu items, restaurants, promos, and users).*

---

## 📦 Verified Features & Architecture

1. **AddressModal**: City selector, simulated GPS "Locate Me" button, and clickable popular locations list.
2. **FiltersSidebar**: Multi-cuisine checkbox checklist, sorting options (Recommended, Top Rated, Fastest, Lowest Delivery, Lowest Min. Order, and Distance), rating filter, price ranges, and special offers toggle.
3. **Cart Drawer**: Sidebar item listing, quantity adjusters, clear cart button, and live checkout CTA.
4. **Promo Codes**: Local code validation against IndexedDB supporting percent/flat discounts, minimum order constraints, and expiration checks:
   - `PANDA20` — 20% Discount (No minimum)
   - `SAVE100` — ₨100 Flat Discount (Min. order ₨500)
   - `BIGORDER` — ₨200 Flat Discount (Min. order ₨2,000)
   - `EXPIRED50` — Expired code testing
5. **Admin Route Guards**: Deliberate path restriction that blocks non-admin users from opening `/admin` paths.
6. **Payment Flow & Error Path**: Supports Card and Cash-on-Delivery options, with explicit validation (submitting with empty card info triggers errors).
7. **Cascade Deletes**: Restricts deleting restaurants with active orders. Non-ordered restaurants will cascade-delete their menu items, reviews, and favorites.
8. **Dark Mode Contrast**: Native dark mode classes in `index.css` crafted to sustain contrast compliance (WCAG AA).
9. **Reset Demo Data**: Easily reset all database state back to defaults using the "Reset Demo Data" button in the footer.
