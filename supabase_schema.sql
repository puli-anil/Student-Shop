-- ====================================================================
-- STUDENT SECOND-HAND MARKETPLACE - MINIMAL PRODUCTION SCHEMA
-- Run in Supabase Dashboard -> SQL Editor
-- Creates 3 minimal tables + 1 Cloud Object Storage bucket ('product-images')
-- Strict RLS prevents anonymous public writes or private user table reads.
-- Server APIs use SUPABASE_SERVICE_ROLE_KEY securely.
-- ====================================================================

-- 1. Users Table (Students + 1 Fixed Primary Super Admin)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT DEFAULT '',
  college_name TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('STUDENT', 'SUPER_ADMIN')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  verified BOOLEAN DEFAULT false,
  password_hash TEXT NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure columns exist if upgrading an existing users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS college_name TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'STUDENT';
ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1;

-- 2. Advertisements / Listings Table (Stores image URLs & metadata, NEVER raw files)
CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  price NUMERIC DEFAULT 0,
  category TEXT NOT NULL,
  condition TEXT DEFAULT 'Good',
  campus TEXT NOT NULL,
  hostel TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'hidden')),
  image_url TEXT NOT NULL DEFAULT '',
  image_path TEXT DEFAULT '',
  image_size INTEGER DEFAULT 0,
  image_mime TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure columns exist if upgrading an existing listings table
ALTER TABLE listings ADD COLUMN IF NOT EXISTS condition TEXT DEFAULT 'Good';
ALTER TABLE listings ADD COLUMN IF NOT EXISTS hostel TEXT DEFAULT '';
ALTER TABLE listings ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE listings ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE listings ADD COLUMN IF NOT EXISTS image_path TEXT DEFAULT '';
ALTER TABLE listings ADD COLUMN IF NOT EXISTS image_size INTEGER DEFAULT 0;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS image_mime TEXT DEFAULT '';
ALTER TABLE listings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 3. Admin Action Audit Logs
CREATE TABLE IF NOT EXISTS admin_logs (
  id BIGSERIAL PRIMARY KEY,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Private 1-on-1 Buyer-Seller Messages (Scoped to listing_id + buyer_id)
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (Deny direct anonymous access to sensitive tables)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Deny anon users" ON users;
CREATE POLICY "Deny anon users" ON users FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "Deny anon admin_logs" ON admin_logs;
CREATE POLICY "Deny anon admin_logs" ON admin_logs FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "Deny anon messages" ON messages;
CREATE POLICY "Deny anon messages" ON messages FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "Deny direct anon listings writes" ON listings;
DROP POLICY IF EXISTS "Public read active listings" ON listings;
CREATE POLICY "Public read active listings" ON listings FOR SELECT USING (status = 'active');

-- Indexes for fast paginated queries & searches
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_listings_status_created ON listings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_campus ON listings(campus);
CREATE INDEX IF NOT EXISTS idx_listings_user_id ON listings(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON admin_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(listing_id, buyer_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_seller ON messages(seller_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_buyer ON messages(buyer_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

-- 4. Create Cloud Object Storage Bucket for Product Images (Max 2 MB, JPG/PNG/WEBP)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');
