# TenderSide MVP – Database Schema & Row Level Security

Complete SQL for tables and secure RLS policies.

---

## 1. Core Tables

### Waitlist
```sql
CREATE TABLE waitlist (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Profiles (with role support)
```sql
-- Assuming you already have a profiles table linked to auth.users
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';
```

### Manuals
```sql
CREATE TABLE manuals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'My Human Manual',
  content JSONB NOT NULL,
  answers JSONB NOT NULL,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Share Tokens
```sql
CREATE TABLE share_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  manual_id UUID NOT NULL REFERENCES manuals(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE,
  revoked_at TIMESTAMP WITH TIME ZONE,
  view_count INTEGER DEFAULT 0,
  last_viewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Useful indexes
CREATE INDEX IF NOT EXISTS idx_share_tokens_token ON share_tokens(token);
CREATE INDEX IF NOT EXISTS idx_share_tokens_expires_at ON share_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_share_tokens_revoked_at ON share_tokens(revoked_at);
```

### Admin Logs (Audit)
```sql
CREATE TABLE admin_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES auth.users(id),
  action TEXT NOT NULL,          -- e.g. 'delete_waitlist_entry'
  target TEXT,                   -- email or id that was affected
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## 2. Row Level Security Policies

### Profiles
```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

### Waitlist
```sql
ALTER TABLE waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can insert into waitlist"
ON waitlist FOR INSERT TO public
WITH CHECK (true);

CREATE POLICY "Admins can view waitlist"
ON waitlist FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admins can delete from waitlist"
ON waitlist FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);
```

### Admin Logs
```sql
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can insert logs"
ON admin_logs FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admins can view logs"
ON admin_logs FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'admin'
  )
);
```

### Manuals
```sql
ALTER TABLE manuals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own manuals"
ON manuals FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own manuals"
ON manuals FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own manuals"
ON manuals FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own manuals"
ON manuals FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Public access via valid share token
CREATE POLICY "Anyone with valid active share token can view manual"
ON manuals FOR SELECT TO public
USING (
  EXISTS (
    SELECT 1 FROM share_tokens
    WHERE share_tokens.manual_id = manuals.id
      AND share_tokens.revoked_at IS NULL
      AND (share_tokens.expires_at IS NULL OR share_tokens.expires_at > NOW())
  )
);
```

### Share Tokens
```sql
ALTER TABLE share_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view own share tokens"
ON share_tokens FOR SELECT TO authenticated
USING (auth.uid() = created_by);

CREATE POLICY "Owners can create share tokens"
ON share_tokens FOR INSERT TO authenticated
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Owners can delete own share tokens"
ON share_tokens FOR DELETE TO authenticated
USING (auth.uid() = created_by);
```

---

## 3. Useful Maintenance Queries

```sql
-- Clean up expired tokens
DELETE FROM share_tokens
WHERE expires_at IS NOT NULL
  AND expires_at < NOW();

-- Clean up revoked tokens older than 90 days (optional)
DELETE FROM share_tokens
WHERE revoked_at IS NOT NULL
  AND revoked_at < NOW() - INTERVAL '90 days';
```

---

*Last updated: July 30, 2026*