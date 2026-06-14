-- DevMarket initial schema
-- Run this in your Supabase SQL editor

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug      TEXT UNIQUE NOT NULL,
  label     TEXT NOT NULL,
  icon      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  role          TEXT NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer', 'seller', 'admin')),
  name          TEXT NOT NULL DEFAULT '',
  bio           TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT NOT NULL DEFAULT '',
  portfolio_url TEXT NOT NULL DEFAULT '',
  stack         TEXT[] NOT NULL DEFAULT '{}',
  rating_avg    DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.services (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  category      TEXT REFERENCES public.categories(slug) ON DELETE SET NULL,
  price_usd     DECIMAL(10,2) NOT NULL,
  delivery_days INTEGER NOT NULL DEFAULT 7,
  features      TEXT[] NOT NULL DEFAULT '{}',
  demo_url      TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT NOT NULL DEFAULT '',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id          UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  seller_id         UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  service_id        UUID REFERENCES public.services(id) ON DELETE SET NULL,
  status            TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','paid','in_progress','delivered','completed')),
  price_usd         DECIMAL(10,2) NOT NULL,
  stripe_session_id TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID REFERENCES public.orders(id) ON DELETE CASCADE UNIQUE NOT NULL,
  buyer_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  seller_id  UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  rating     INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment    TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews    ENABLE ROW LEVEL SECURITY;

-- Categories: public read
CREATE POLICY "categories_select_all"
  ON public.categories FOR SELECT USING (true);

-- Profiles: public read; owner can insert/update
CREATE POLICY "profiles_select_all"
  ON public.profiles FOR SELECT USING (true);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Services: active = public; owner sees all their own
CREATE POLICY "services_select"
  ON public.services FOR SELECT USING (
    is_active = true OR
    seller_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "services_insert"
  ON public.services FOR INSERT WITH CHECK (
    seller_id IN (
      SELECT id FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'seller'
    )
  );

CREATE POLICY "services_update"
  ON public.services FOR UPDATE USING (
    seller_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "services_delete"
  ON public.services FOR DELETE USING (
    seller_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- Orders: buyer and seller of that order can see it
CREATE POLICY "orders_select"
  ON public.orders FOR SELECT USING (
    buyer_id  IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()) OR
    seller_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "orders_insert"
  ON public.orders FOR INSERT WITH CHECK (
    buyer_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "orders_update_seller"
  ON public.orders FOR UPDATE USING (
    seller_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- Reviews: public read; buyer inserts only for delivered/completed orders
CREATE POLICY "reviews_select_all"
  ON public.reviews FOR SELECT USING (true);

CREATE POLICY "reviews_insert"
  ON public.reviews FOR INSERT WITH CHECK (
    buyer_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.orders
      WHERE id = order_id
        AND status IN ('delivered', 'completed')
        AND buyer_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
    )
  );

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-create profile when a user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, role, name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'buyer'),
    COALESCE(NEW.raw_user_meta_data->>'name', '')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Recalculate seller rating_avg when a review is added
CREATE OR REPLACE FUNCTION public.update_seller_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET rating_avg = (
    SELECT COALESCE(ROUND(AVG(rating)::NUMERIC, 2), 0)
    FROM public.reviews
    WHERE seller_id = NEW.seller_id
  )
  WHERE id = NEW.seller_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_review_created ON public.reviews;
CREATE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_seller_rating();

-- ============================================================
-- SEED: CATEGORIES
-- ============================================================

INSERT INTO public.categories (slug, label, icon) VALUES
  ('vitrina',      'Sitio vitrina estático',           '🖥️'),
  ('presencia',    'Sitio con contacto + WhatsApp',    '📱'),
  ('plataforma',   'Sitio con blog y agenda',          '📝'),
  ('auth-system',  'Sistema con autenticación y roles','🔐'),
  ('reservas',     'Plataforma de reservas + pagos',   '📅'),
  ('dashboard',    'Dashboard y analítica',            '📊'),
  ('marketplace',  'Marketplace',                      '🛒'),
  ('apuestas',     'Plataforma de juegos / apuestas',  '🎲')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- STORAGE: create a public bucket for avatars & thumbnails
-- (run via Supabase dashboard or Storage API separately)
-- Bucket name: "devmarket"  — public read, authenticated write
-- ============================================================
