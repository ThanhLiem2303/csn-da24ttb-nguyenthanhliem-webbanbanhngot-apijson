CREATE TABLE IF NOT EXISTS public.users (
  id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
  salt text NOT NULL, password_hash text NOT NULL, created_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY, user_id text, customer jsonb, status text,
  total integer, subtotal integer, discount integer, coupon_code text,
  status_history jsonb, created_at timestamptz, completed_at timestamptz,
  cancelled_at timestamptz, cancellation_reason text
);
CREATE TABLE IF NOT EXISTS public.order_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, order_id text, cake_id text,
  name text, price integer, quantity integer, image_url text, note text
);
CREATE TABLE IF NOT EXISTS public.reviews (
  id text PRIMARY KEY, cake_id text, cake_name text, order_id text,
  user_id text, author text, rating integer, comment text, created_at timestamptz,
  hidden boolean, reply jsonb
);
CREATE TABLE IF NOT EXISTS public.sessions (
  token_hash text PRIMARY KEY, user_id text NOT NULL, role text NOT NULL, expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.custom_requests (
  id text PRIMARY KEY, type text, size text, flavor text, color text, inscription text,
  pickup_date date, image jsonb, customer jsonb, created_at timestamptz
);
