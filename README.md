# Zestrun

Food delivery for Islamabad, Lahore, Karachi and Rawalpindi: customers order and pay in cash, kitchens manage their menu and orders, and an administrator looks after the whole catalogue. React and Vite in front, a small Node API and Postgres behind.

The kitchens, shops and pantry products seeded with the app are illustrative: no food or goods are dispatched from them. Kitchens added by partners are theirs to run.

![Zestrun home page](docs/screenshot.jpg)

## Features

- Browse by city, cuisine, price and offers; search finds dishes as well as restaurants; command palette (Ctrl K)
- Menus with portions and extras, promo codes, delivery fee and minimum order, delivery or pickup, rider tip and note
- Cash on delivery only. Prices, discounts and totals are computed on the server
- Order tracking with a 3D route, notifications, cancellation, reorder and printable receipt
- Accounts with saved addresses, favourites, basket and reviews that follow you across devices
- Kitchen studio: add a kitchen and dishes, publish it, move orders through their stages, reply to reviews
- Administrators also manage promo codes, users and kitchen suspension
- Light and dark themes; three.js scenes load on demand, pause off screen, respect reduced motion and fall back without WebGL

## Run

```bash
npm ci
npm run dev      # app and API on http://localhost:4130
npm test
npm run lint
npm run build
npm start        # serves dist/ and the API on http://localhost:4131
```

Without `DATABASE_URL`, development uses an embedded Postgres (PGlite) stored in `.pglite/`.

## Environment

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` (or `POSTGRES_URL`) | in production | Postgres connection. All tables live in the schema `zestrun` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | optional | Creates the administrator on start (password of 10 characters or more) |

The schema and the catalogue are created on first request. On Vercel, `api/index.js` serves the API and `vercel.json` routes to it.

## Notes

- Sessions are HttpOnly cookies; passwords are hashed with scrypt; sign-in is rate limited in the database.
- Seeded kitchens have no operator, so their order progress is estimated from the order time. Partner kitchens update it by hand.
- No email or SMS is sent and there is no password reset.
- Photos can be picked from the built-in library or linked by https; uploading is not supported.

## Credits

Photographs in `public/img` are from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license).
