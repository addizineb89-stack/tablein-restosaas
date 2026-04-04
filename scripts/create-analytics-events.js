// Creates analytics_events table in Supabase
const { createClient } = require('@supabase/supabase-js');

const PROJECT_REF = 'jecysqnbvmprcmkmfxwj';
const SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImplY3lzcW5idm1wcmNta21meHdqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NTA0MSwiZXhwIjoyMDg5ODUxMDQxfQ.g4l0z1YwB9Cbze0JOvLN056qfbb0oSbAZpWbJEQsJ0g';

const SQL = `
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view','call_click','whatsapp_click','view_click')),
  visitor_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='analytics_events' AND policyname='ae_insert') THEN
    CREATE POLICY "ae_insert" ON public.analytics_events FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='analytics_events' AND policyname='ae_select') THEN
    CREATE POLICY "ae_select" ON public.analytics_events FOR SELECT USING (true);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS ae_restaurant_idx ON public.analytics_events(restaurant_id);
CREATE INDEX IF NOT EXISTS ae_created_at_idx ON public.analytics_events(created_at);
CREATE INDEX IF NOT EXISTS ae_type_idx ON public.analytics_events(event_type);
`;

console.log('SQL to run in Supabase SQL Editor:\n');
console.log(SQL);
console.log('\nTrying Management API...');

fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SERVICE_KEY}` },
  body: JSON.stringify({ query: SQL }),
}).then(async r => {
  const d = await r.json();
  if (!r.ok) console.log('Management API failed (run SQL manually above):', d.message);
  else console.log('Success!');
}).catch(() => console.log('Network error — run SQL manually in Supabase dashboard'));
