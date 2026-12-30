// Everything lives in the "zestrun" schema: the database is shared with other apps.
export const SCHEMA_VERSION = 3;

export const SCHEMA = [
  `create table if not exists zestrun.meta (id int primary key, version int not null)`,
  `create table if not exists zestrun.users (
     id serial primary key, name text not null, email text not null unique, password_hash text not null,
     role text not null default 'customer', phone text not null default '', created_at timestamptz not null default now())`,
  `create table if not exists zestrun.sessions (
     token_hash text primary key, user_id int not null references zestrun.users(id) on delete cascade, expires_at timestamptz not null)`,
  `create table if not exists zestrun.rate_limits (key text primary key, count int not null, reset_at timestamptz not null)`,
  `create table if not exists zestrun.restaurants (
     id serial primary key, owner_id int references zestrun.users(id) on delete set null, name text not null,
     cuisines jsonb not null default '[]', city text not null, price_range int not null default 2,
     description text not null default '', image text not null, delivery_time_mins int not null default 30,
     delivery_fee int not null default 49, min_order int not null default 300, address text not null default '',
     has_offers boolean not null default false, is_open boolean not null default true,
     status text not null default 'draft', created_at timestamptz not null default now())`,
  `create table if not exists zestrun.menu_items (
     id serial primary key, restaurant_id int not null references zestrun.restaurants(id) on delete cascade,
     category text not null, name text not null, price int not null, description text not null default '', image text not null,
     is_popular boolean not null default false, is_veg boolean not null default false,
     variants jsonb not null default '[]', addons jsonb not null default '[]', available boolean not null default true)`,
  `create index if not exists menu_items_restaurant on zestrun.menu_items (restaurant_id)`,
  `create table if not exists zestrun.orders (
     id serial primary key, user_id int not null references zestrun.users(id) on delete cascade,
     restaurant_id int references zestrun.restaurants(id) on delete set null, kind text not null default 'food',
     restaurant_name text not null, customer_name text not null, phone text not null, items jsonb not null,
     subtotal int not null, discount int not null default 0, delivery_fee int not null default 0, tax int not null default 0,
     tip int not null default 0, total int not null, promo_code text, delivery_type text not null, address text not null,
     note text not null default '', status text not null default 'placed', auto boolean not null default false,
     eta_mins int not null default 30, client_key text, placed_at timestamptz not null default now(), status_at timestamptz,
     unique (user_id, client_key))`,
  `create index if not exists orders_user on zestrun.orders (user_id, placed_at desc)`,
  `create index if not exists orders_restaurant on zestrun.orders (restaurant_id, placed_at desc)`,
  `create table if not exists zestrun.reviews (
     id serial primary key, restaurant_id int not null references zestrun.restaurants(id) on delete cascade,
     user_id int not null references zestrun.users(id) on delete cascade, rating int not null check (rating between 1 and 5),
     comment text not null, reply text not null default '', created_at timestamptz not null default now(),
     unique (restaurant_id, user_id))`,
  `create table if not exists zestrun.promo_codes (
     id serial primary key, code text not null unique, discount_type text not null, value int not null,
     min_order_value int not null default 0, description text not null default '', is_active boolean not null default true,
     expires_at date not null)`,
  `create table if not exists zestrun.products (
     id serial primary key, name text not null, category text not null, section text not null,
     is_on_sale boolean not null default false, price int not null, original_price int not null, image text not null)`,
  `create table if not exists zestrun.shops (
     id serial primary key, name text not null, shop_type text not null, city text not null, image text not null,
     delivery_time_mins int not null, delivery_fee int not null, has_offers boolean not null default false)`,
  `create table if not exists zestrun.favorites (
     user_id int not null references zestrun.users(id) on delete cascade, type text not null, target_id int not null,
     primary key (user_id, type, target_id))`,
  `create table if not exists zestrun.addresses (
     id serial primary key, user_id int not null references zestrun.users(id) on delete cascade,
     label text not null, city text not null, line text not null, is_default boolean not null default false)`,
  `create table if not exists zestrun.carts (
     user_id int primary key references zestrun.users(id) on delete cascade, data jsonb not null, updated_at timestamptz not null default now())`,
  `create table if not exists zestrun.notifications (
     id serial primary key, user_id int not null references zestrun.users(id) on delete cascade, title text not null,
     body text not null default '', link text not null default '', read boolean not null default false,
     created_at timestamptz not null default now())`,

  // Version 2: opening hours, ordering ahead, rewards, group orders and the order help desk.
  `alter table zestrun.restaurants add column if not exists hours jsonb`,
  `alter table zestrun.restaurants add column if not exists busy_mins int not null default 0`,
  `alter table zestrun.orders add column if not exists scheduled_for timestamptz`,
  `alter table zestrun.orders add column if not exists points_used int not null default 0`,
  `alter table zestrun.orders add column if not exists credit_used int not null default 0`,
  `create table if not exists zestrun.group_orders (
     code text primary key, host_id int not null references zestrun.users(id) on delete cascade,
     restaurant_id int not null references zestrun.restaurants(id) on delete cascade, status text not null default 'open',
     locked boolean not null default false, order_id int references zestrun.orders(id) on delete set null,
     created_at timestamptz not null default now(), expires_at timestamptz not null)`,
  `create table if not exists zestrun.group_lines (
     id serial primary key, code text not null references zestrun.group_orders(code) on delete cascade,
     user_id int not null references zestrun.users(id) on delete cascade, menu_item_id int not null,
     qty int not null, variant_label text not null default '-', created_at timestamptz not null default now())`,
  `create table if not exists zestrun.tickets (
     id serial primary key, order_id int not null unique references zestrun.orders(id) on delete cascade,
     user_id int not null references zestrun.users(id) on delete cascade,
     restaurant_id int references zestrun.restaurants(id) on delete set null, reason text not null,
     status text not null default 'open', credit int not null default 0,
     created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
  `create table if not exists zestrun.ticket_messages (
     id serial primary key, ticket_id int not null references zestrun.tickets(id) on delete cascade,
     author_id int not null references zestrun.users(id) on delete cascade, from_staff boolean not null default false,
     body text not null, created_at timestamptz not null default now())`,

  // Version 3: password reset with a one-time recovery code.
  `alter table zestrun.users add column if not exists recovery_hash text`,
];
