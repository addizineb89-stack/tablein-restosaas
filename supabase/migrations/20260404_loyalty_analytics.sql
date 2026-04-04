-- Loyalty points table
CREATE TABLE IF NOT EXISTS public.loyalty_points (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  action_type TEXT NOT NULL CHECK (action_type IN ('reservation', 'order', 'review', 'first_visit')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Loyalty rewards table
CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  points_required INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Page views table (if not already created)
CREATE TABLE IF NOT EXISTS public.page_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  visitor_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS
ALTER TABLE public.loyalty_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "loyalty_points_select" ON public.loyalty_points;
DROP POLICY IF EXISTS "loyalty_points_insert" ON public.loyalty_points;
DROP POLICY IF EXISTS "loyalty_rewards_select" ON public.loyalty_rewards;
DROP POLICY IF EXISTS "loyalty_rewards_owner" ON public.loyalty_rewards;
DROP POLICY IF EXISTS "page_views_select" ON public.page_views;
DROP POLICY IF EXISTS "page_views_insert" ON public.page_views;

CREATE POLICY "loyalty_points_select" ON public.loyalty_points FOR SELECT USING (true);
CREATE POLICY "loyalty_points_insert" ON public.loyalty_points FOR INSERT WITH CHECK (true);
CREATE POLICY "loyalty_rewards_select" ON public.loyalty_rewards FOR SELECT USING (true);
CREATE POLICY "loyalty_rewards_owner" ON public.loyalty_rewards FOR ALL USING (
  restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = auth.uid())
);
CREATE POLICY "page_views_select" ON public.page_views FOR SELECT USING (true);
CREATE POLICY "page_views_insert" ON public.page_views FOR INSERT WITH CHECK (true);

-- Indexes
CREATE INDEX IF NOT EXISTS loyalty_points_phone_idx ON public.loyalty_points(phone);
CREATE INDEX IF NOT EXISTS loyalty_points_restaurant_idx ON public.loyalty_points(restaurant_id);
CREATE INDEX IF NOT EXISTS page_views_restaurant_idx ON public.page_views(restaurant_id);
CREATE INDEX IF NOT EXISTS page_views_created_at_idx ON public.page_views(created_at);
