# Zestrun

Food delivery for Islamabad, Lahore, Karachi and Rawalpindi. Customers order alone or as a group and pay in cash, kitchens run their menu, hours, orders and customer requests, and an administrator looks after the whole catalogue. React and Vite in front, a small Node API and Postgres behind.

The kitchens, shops and pantry products seeded with the app are illustrative: no food or goods are dispatched from them. Kitchens added by partners are theirs to run.

![Zestrun home page](docs/screenshot.jpg)

Full documentation: [docs/Zestrun-Documentation.pdf](docs/Zestrun-Documentation.pdf)

## Features

**Customers**

- Browse by city, cuisine, price and offers; search finds dishes as well as restaurants; command palette (Ctrl K)
- Menus with portions and extras, promo codes, delivery fee and minimum order, delivery or pickup, rider tip and note
- **Group orders:** share a link, each person adds their own dishes, the host checks out once and sees who owes what
- **Order ahead:** half-hour slots up to three days out, inside the kitchen's opening hours
- **Kitchen rewards:** one point per Rs 20 of food on delivered orders, spent at the same kitchen from 50 points
- **Order help:** report a problem, talk to the kitchen, receive credit for that kitchen when it gives it
- Order tracking with a 3D route, notifications, cancellation, reorder and printable receipt
- Accounts with saved addresses, favourites, basket and reviews (after an order has arrived)

**Kitchen studio**

- Add a kitchen and dishes, publish it, move orders through their stages, print a ticket
- Weekly opening hours, pause, and a busy mode that adds 10 to 30 minutes
- **Help requests:** reply to customers and resolve, with credit up to what was paid
- **Insights:** sales, average order, cancellations, returning customers, top dishes, busy hours and weekdays for 7, 30 or 90 days, with a CSV export
- Reply to reviews. Administrators also manage promo codes, users and kitchen suspension

**Interface:** white, near-black, tomato and butter yellow, light and dark themes, a tab bar on phones. three.js scenes (the meal tray, group table, delivery route, delivery bag, city blocks, order chart) load on demand, pause off screen, respect reduced motion and fall back without WebGL.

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

The schema and catalogue are created, and upgraded, on the first request. On Vercel, `api/index.js` serves the API and `vercel.json` routes to it.

## Tests

`npm test` runs 25 tests on an in-memory Postgres: the schema, sign-up and sign-in, server-side pricing, permissions between accounts, reviews, opening hours and slots, rewards, help requests, group orders, insights and CSV escaping.

## Limits

- Cash only. No card payments, email or SMS, and no password reset.
- Seeded kitchens have no operator: their order progress is estimated from the order time, and only an administrator can answer help requests about them.
- Because seeded orders complete by themselves, points can be earned on them without paying. Points work only at that kitchen.
- Opening hours and slots use Pakistan time.
- The order chart shows the last 14 days; the other insight figures cover the chosen period, and read at most the latest 500 orders.
- Photos can be picked from the built-in library or linked by https; uploading is not supported.

## Credits

Photographs in `public/img` are from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license).
