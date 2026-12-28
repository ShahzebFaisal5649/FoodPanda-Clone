# Zestrun

A food delivery demo built with React, Vite and IndexedDB. It runs entirely in the browser: there is no server, no real payment and no real business. Every restaurant, shop, product, person and price is made up.

![Zestrun home page](docs/screenshot.jpg)

## Features

- Landing page with cuisine tiles, offers and photography; light and dark themes; designed empty states
- A three.js model of the delivery route: the rider moves with the order, and a preview on the home page lets you step through the stages (flat drawing without WebGL)
- Search finds dishes as well as restaurants; search within a menu; vegetarian filter
- Reorder a past order at current menu prices; rider tip and order note; printable receipt
- Side panel on restaurant pages with progress to the minimum order
- Browse restaurants by city with search, cuisine, rating, price and offer filters
- Menu with portions and extras, one-restaurant cart, promo codes, delivery fee and minimum order per restaurant
- Checkout with cash or a mock card form (card details are validated and never stored)
- Live order tracking: a timed status timeline, rider on an illustrated route, ETA and cancellation
- Pantry (grocery) basket, shop directory, favourites, reviews, order history, dark mode
- Admin panel for restaurants, menu items, promo codes, orders and users

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | diner@zestrun.demo | demo123 |
| Admin | admin@zestrun.demo | admin123 |

Promo codes: `ZEST20`, `SAVE100`, `BIGORDER`.

## Credits

Photographs in `public/img` are from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license).

## Run

```bash
npm ci
npm run dev      # development
npm test         # unit tests (pricing, tracking, password hashing)
npm run lint
npm run build
```

## Limits

- Data lives in your browser. "Reset Demo Data" in the footer restores it.
- Login and the admin guard are client-side only, with a fast hash for demo passwords. Do not use this pattern for real accounts.
- Tracking is simulated from the order time: an order is delivered in under a minute. The route is an illustration, not a map. Vegetarian marks are part of the made-up sample data.
- Tests cover the pure logic, not the UI.

`vercel.json` rewrites all paths to `index.html` so deep links survive a refresh.
