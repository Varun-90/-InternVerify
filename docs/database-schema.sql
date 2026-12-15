-- Reference PostgreSQL / Supabase Schema for Internship Verification Demo
-- Note: The live AI Studio deployment runs on Firebase Firestore (see firebase-blueprint.json & firestore.rules).
-- Use this SQL migration if deploying an external PostgreSQL / Supabase backend.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.internship_certificates (
  record_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number  VARCHAR(48) NOT NULL UNIQUE
                    CHECK (reference_number ~ '^[A-Z0-9][A-Z0-9_-]{2,47}$'),
  full_name         VARCHAR(120) NOT NULL CHECK (char_length(full_name) >= 2),
  email             VARCHAR(160) NOT NULL CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  position          VARCHAR(140) NOT NULL CHECK (char_length(position) >= 2),
  start_date        DATE NOT NULL,
  end_date          DATE,
  expiry_date       DATE NOT NULL DEFAULT DATE '2032-12-31',
  status            VARCHAR(16) NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'completed', 'expired', 'revoked')),
  created_by        TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_end_after_start CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS public.verification_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number  VARCHAR(48) NOT NULL
                    REFERENCES public.internship_certificates(reference_number)
                    ON DELETE CASCADE,
  candidate_name    VARCHAR(120) NOT NULL,
  source            VARCHAR(20) NOT NULL CHECK (source IN ('qr_scan', 'manual_search')),
  outcome           VARCHAR(16) NOT NULL CHECK (outcome IN ('active', 'completed', 'expired', 'revoked')),
  verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_users (
  uid               TEXT PRIMARY KEY,
  email             VARCHAR(160) NOT NULL UNIQUE,
  role              VARCHAR(16) NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certificates_status ON public.internship_certificates(status);
CREATE INDEX IF NOT EXISTS idx_verification_logs_ref ON public.verification_logs(reference_number, verified_at DESC);

-- Row Level Security (Supabase / PostgreSQL)
ALTER TABLE public.internship_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Administrators have full control over certificates
CREATE POLICY "Admins manage certificates"
  ON public.internship_certificates
  FOR ALL
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE uid = auth.uid()::text))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE uid = auth.uid()::text));

-- Public exact-match verification via RPC function (prevents bulk SELECT enumeration)
CREATE OR REPLACE FUNCTION public.verify_certificate_by_reference(p_reference_number TEXT)
RETURNS TABLE (
  record_id UUID,
  reference_number VARCHAR(48),
  full_name VARCHAR(120),
  email VARCHAR(160),
  position VARCHAR(140),
  start_date DATE,
  end_date DATE,
  expiry_date DATE,
  status VARCHAR(16),
  created_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT
    c.record_id,
    c.reference_number,
    c.full_name,
    c.email,
    c.position,
    c.start_date,
    c.end_date,
    c.expiry_date,
    CASE
      WHEN c.status = 'revoked' THEN 'revoked'
      WHEN c.expiry_date < CURRENT_DATE THEN 'expired'
      ELSE c.status
    END AS status,
    c.created_at
  FROM public.internship_certificates c
  WHERE c.reference_number = UPPER(TRIM(p_reference_number))
  LIMIT 1;
$$;
