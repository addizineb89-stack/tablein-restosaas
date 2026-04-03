-- Activer l'extension pgvector
create extension if not exists vector;

-- Ajouter la colonne embedding aux menu_items (768 dimensions = Gemini text-embedding-004)
alter table menu_items
  add column if not exists embedding vector(768);

-- Index pour la recherche par similarité cosinus (ivfflat = rapide pour > 1000 lignes)
create index if not exists menu_items_embedding_idx
  on menu_items
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

-- Fonction de recherche sémantique
create or replace function search_menu_items(
  query_embedding vector(768),
  restaurant_id_filter uuid,
  match_threshold float default 0.5,
  match_count int default 8
)
returns table (
  id uuid,
  name text,
  description text,
  price numeric,
  image_url text,
  category text,
  is_available boolean,
  sort_order int,
  similarity float
)
language sql stable
as $$
  select
    m.id,
    m.name,
    m.description,
    m.price,
    m.image_url,
    m.category,
    m.is_available,
    m.sort_order,
    1 - (m.embedding <=> query_embedding) as similarity
  from menu_items m
  where
    m.restaurant_id = restaurant_id_filter
    and m.is_available = true
    and m.embedding is not null
    and 1 - (m.embedding <=> query_embedding) > match_threshold
  order by m.embedding <=> query_embedding
  limit match_count;
$$;
