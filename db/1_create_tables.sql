-- 1_create_tables.sql
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS links (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NULL,
  slug VARCHAR(128) NOT NULL UNIQUE,
  target TEXT NOT NULL,
  title TEXT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NULL,
  is_public BOOLEAN DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_links_slug ON links(slug);

CREATE TABLE IF NOT EXISTS clicks (
  id BIGSERIAL PRIMARY KEY,
  link_id BIGINT REFERENCES links(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  referer TEXT NULL,
  user_agent TEXT NULL,
  ip inet NULL,
  country TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_clicks_link_created_at ON clicks(link_id, created_at);