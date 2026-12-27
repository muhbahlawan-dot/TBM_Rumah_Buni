-- =============================================================================
-- TBM Rumah Buni - Library Management System Migration (Tahap 2)
-- Compatible with existing public.roles, public.users, public.news, public.services
-- Auth architecture: custom JWT (jose) + httpOnly cookie, server-side Supabase
--                    admin client (service_role). RLS enabled with deny-all
--                    for anon/authenticated so browser cannot access tables.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Seed role 'petugas' (keep existing 'admin' and 'user' intact)
--    Note: role 'user' is treated as 'anggota' by the application so existing
--    accounts continue working without breaking changes.
-- -----------------------------------------------------------------------------
INSERT INTO public.roles (id, name, description, permissions, is_system, created_at)
VALUES (
  gen_random_uuid(),
  'petugas',
  'Petugas perpustakaan untuk mengelola buku, eksemplar, peminjaman, dan pengembalian',
  'library.manage',
  true,
  now()
)
ON CONFLICT (name) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Sequences for non-reusable, race-safe auto-generated codes
-- -----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.seq_member_number START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public.seq_inventory_code START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public.seq_request_code START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE IF NOT EXISTS public.seq_loan_code START WITH 1 INCREMENT BY 1 NO CYCLE;

-- -----------------------------------------------------------------------------
-- 3. Shared updated_at trigger function
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Tables
-- -----------------------------------------------------------------------------

-- 4.1 Member profiles (1-1 with public.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE RESTRICT,
  member_number text NOT NULL UNIQUE DEFAULT ('LIB-M' || lpad(nextval('public.seq_member_number')::text, 6, '0')),
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  member_type text NOT NULL DEFAULT 'umum'
    CHECK (member_type IN ('umum', 'pelajar', 'mahasiswa')),
  membership_status text NOT NULL DEFAULT 'aktif'
    CHECK (membership_status IN ('aktif', 'nonaktif', 'dibekukan')),
  registered_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_member_number_format CHECK (member_number ~ '^LIB-M[0-9]{6,}$')
);

-- 4.2 Digital member cards
CREATE TABLE IF NOT EXISTS public.member_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  card_code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'revoked', 'expired')),
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_member_cards_active_profile
  ON public.member_cards (profile_id)
  WHERE status = 'active';

-- 4.3 Book categories
CREATE TABLE IF NOT EXISTS public.book_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  archived_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.4 Books (bibliographic metadata; separated from physical copies)
CREATE TABLE IF NOT EXISTS public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NULL REFERENCES public.book_categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  isbn text NOT NULL DEFAULT '',
  author text NOT NULL,
  publisher text NOT NULL DEFAULT '',
  publish_year integer NULL CHECK (publish_year IS NULL OR (publish_year >= 1400 AND publish_year <= 2100)),
  description text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  archived_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.5 Physical book copies (each copy has its own unique inventory barcode)
CREATE TABLE IF NOT EXISTS public.book_copies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  inventory_code text NOT NULL UNIQUE DEFAULT ('LIB-' || lpad(nextval('public.seq_inventory_code')::text, 6, '0')),
  status text NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'borrowed', 'maintenance', 'lost')),
  condition text NOT NULL DEFAULT 'baik'
    CHECK (condition IN ('baik', 'rusak', 'hilang')),
  notes text NOT NULL DEFAULT '',
  archived_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_inventory_code_format CHECK (inventory_code ~ '^LIB-[0-9]{6,}$')
);

-- 4.6 Online borrow requests
CREATE TABLE IF NOT EXISTS public.borrow_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code text NOT NULL UNIQUE DEFAULT ('REQ-' || lpad(nextval('public.seq_request_code')::text, 6, '0')),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'expired', 'fulfilled')),
  pickup_deadline timestamptz NULL,
  notes text NOT NULL DEFAULT '',
  reject_reason text NOT NULL DEFAULT '',
  reviewed_by uuid NULL REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.7 Items inside a borrow request
CREATE TABLE IF NOT EXISTS public.borrow_request_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.borrow_requests(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1 AND quantity <= 5),
  assigned_copy_id uuid NULL REFERENCES public.book_copies(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4.8 Active & historical loans
CREATE TABLE IF NOT EXISTS public.loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_code text NOT NULL UNIQUE DEFAULT ('LN-' || lpad(nextval('public.seq_loan_code')::text, 6, '0')),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  request_id uuid NULL REFERENCES public.borrow_requests(id) ON DELETE SET NULL,
  processed_by uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  borrowed_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'overdue')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.9 Individual physical copies inside a loan
CREATE TABLE IF NOT EXISTS public.loan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES public.loans(id) ON DELETE RESTRICT,
  copy_id uuid NOT NULL REFERENCES public.book_copies(id) ON DELETE RESTRICT,
  returned_at timestamptz NULL,
  return_condition text NULL
    CHECK (return_condition IS NULL OR return_condition IN ('baik', 'rusak', 'hilang')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent double borrowing of the exact same physical copy
CREATE UNIQUE INDEX IF NOT EXISTS idx_loan_items_active_copy
  ON public.loan_items (copy_id)
  WHERE returned_at IS NULL;

-- 4.10 Return transaction history
CREATE TABLE IF NOT EXISTS public.returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_item_id uuid NOT NULL UNIQUE REFERENCES public.loan_items(id) ON DELETE RESTRICT,
  processed_by uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  condition text NOT NULL CHECK (condition IN ('baik', 'rusak', 'hilang')),
  notes text NOT NULL DEFAULT '',
  returned_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4.11 Fines (late, damaged, or lost books)
CREATE TABLE IF NOT EXISTS public.fines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_item_id uuid NOT NULL REFERENCES public.loan_items(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'unpaid'
    CHECK (status IN ('unpaid', 'paid', 'waived')),
  paid_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.12 Audit trail logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NULL REFERENCES public.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 5. Indexes for search, filter, and reporting
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles (membership_status);
CREATE INDEX IF NOT EXISTS idx_books_category ON public.books (category_id) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_books_title ON public.books (lower(title));
CREATE INDEX IF NOT EXISTS idx_books_author ON public.books (lower(author));
CREATE INDEX IF NOT EXISTS idx_books_isbn ON public.books (isbn) WHERE isbn <> '';
CREATE INDEX IF NOT EXISTS idx_book_copies_book ON public.book_copies (book_id) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_book_copies_status ON public.book_copies (status) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_borrow_requests_user ON public.borrow_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_borrow_requests_status ON public.borrow_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_borrow_request_items_request ON public.borrow_request_items (request_id);
CREATE INDEX IF NOT EXISTS idx_loans_user ON public.loans (user_id, borrowed_at DESC);
CREATE INDEX IF NOT EXISTS idx_loans_status_due ON public.loans (status, due_at);
CREATE INDEX IF NOT EXISTS idx_loan_items_loan ON public.loan_items (loan_id);
CREATE INDEX IF NOT EXISTS idx_fines_user_status ON public.fines (user_id, status);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.activity_logs (entity_type, entity_id);

-- -----------------------------------------------------------------------------
-- 6. updated_at triggers
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'member_cards',
    'book_categories',
    'books',
    'book_copies',
    'borrow_requests',
    'loans',
    'fines'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 7. Row Level Security (RLS)
--    All reads/writes go through Next.js server with service_role key.
--    Enabling RLS without anon/authenticated policies enforces deny-all from browser.
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_copies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 8. Atomic PostgreSQL RPC functions (service_role only)
-- -----------------------------------------------------------------------------

-- 8.1 Create member profile + active member card atomically
CREATE OR REPLACE FUNCTION public.rpc_create_member_profile(
  p_user_id uuid,
  p_phone text DEFAULT '',
  p_address text DEFAULT '',
  p_member_type text DEFAULT 'umum'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles;
  v_card public.member_cards;
  v_type text;
BEGIN
  v_type := lower(trim(coalesce(p_member_type, 'umum')));
  IF v_type NOT IN ('umum', 'pelajar', 'mahasiswa') THEN
    RAISE EXCEPTION 'Jenis anggota tidak valid: %', p_member_type;
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE user_id = p_user_id;
  IF FOUND THEN
    SELECT * INTO v_card
    FROM public.member_cards
    WHERE profile_id = v_profile.id AND status = 'active'
    LIMIT 1;

    RETURN jsonb_build_object('profile', to_jsonb(v_profile), 'card', to_jsonb(v_card));
  END IF;

  INSERT INTO public.profiles (user_id, phone, address, member_type, membership_status)
  VALUES (p_user_id, trim(coalesce(p_phone, '')), trim(coalesce(p_address, '')), v_type, 'aktif')
  RETURNING * INTO v_profile;

  INSERT INTO public.member_cards (profile_id, card_code, status)
  VALUES (v_profile.id, v_profile.member_number, 'active')
  RETURNING * INTO v_card;

  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_user_id,
    'member.profile_created',
    'profile',
    v_profile.id::text,
    jsonb_build_object('member_number', v_profile.member_number, 'member_type', v_profile.member_type)
  );

  RETURN jsonb_build_object('profile', to_jsonb(v_profile), 'card', to_jsonb(v_card));
END;
$$;

-- 8.2 Add N physical book copies atomically with unique LIB-###### barcodes
CREATE OR REPLACE FUNCTION public.rpc_add_book_copies(
  p_book_id uuid,
  p_count integer,
  p_condition text DEFAULT 'baik',
  p_notes text DEFAULT '',
  p_actor_id uuid DEFAULT NULL
)
RETURNS SETOF public.book_copies
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_i integer;
  v_copy public.book_copies;
BEGIN
  IF p_count < 1 OR p_count > 100 THEN
    RAISE EXCEPTION 'Jumlah eksemplar harus antara 1 sampai 100.';
  END IF;

  IF p_condition NOT IN ('baik', 'rusak', 'hilang') THEN
    RAISE EXCEPTION 'Kondisi buku tidak valid: %', p_condition;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.books WHERE id = p_book_id AND archived_at IS NULL) THEN
    RAISE EXCEPTION 'Buku tidak ditemukan atau sudah diarsipkan.';
  END IF;

  FOR v_i IN 1..p_count LOOP
    INSERT INTO public.book_copies (book_id, status, condition, notes)
    VALUES (
      p_book_id,
      CASE WHEN p_condition = 'baik' THEN 'available' WHEN p_condition = 'rusak' THEN 'maintenance' ELSE 'lost' END,
      p_condition,
      trim(coalesce(p_notes, ''))
    )
    RETURNING * INTO v_copy;

    RETURN NEXT v_copy;
  END LOOP;

  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_actor_id,
    'book.copies_added',
    'book',
    p_book_id::text,
    jsonb_build_object('count', p_count, 'condition', p_condition)
  );
END;
$$;

-- 8.3 Checkout loan atomically (locks copies FOR UPDATE to prevent double-borrow)
CREATE OR REPLACE FUNCTION public.rpc_checkout_loan(
  p_user_id uuid,
  p_copy_ids uuid[],
  p_processed_by uuid,
  p_due_at timestamptz,
  p_request_id uuid DEFAULT NULL,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles;
  v_loan public.loans;
  v_copy public.book_copies;
  v_copy_id uuid;
  v_request public.borrow_requests;
BEGIN
  IF array_length(p_copy_ids, 1) IS NULL OR array_length(p_copy_ids, 1) = 0 THEN
    RAISE EXCEPTION 'Minimal satu eksemplar buku wajib dipindai.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE user_id = p_user_id AND archived_at IS NULL;
  IF NOT FOUND OR v_profile.membership_status <> 'aktif' THEN
    RAISE EXCEPTION 'Anggota tidak ditemukan atau status keanggotaan tidak aktif.';
  END IF;

  IF p_request_id IS NOT NULL THEN
    SELECT * INTO v_request
    FROM public.borrow_requests
    WHERE id = p_request_id AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND OR v_request.status <> 'approved' THEN
      RAISE EXCEPTION 'Permintaan peminjaman tidak valid atau belum disetujui.';
    END IF;
  END IF;

  INSERT INTO public.loans (user_id, request_id, processed_by, due_at, status, notes)
  VALUES (p_user_id, p_request_id, p_processed_by, p_due_at, 'active', trim(coalesce(p_notes, '')))
  RETURNING * INTO v_loan;

  FOREACH v_copy_id IN ARRAY p_copy_ids LOOP
    SELECT * INTO v_copy
    FROM public.book_copies
    WHERE id = v_copy_id AND archived_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Eksemplar buku tidak ditemukan: %', v_copy_id;
    END IF;

    IF v_copy.status NOT IN ('available', 'reserved') THEN
      RAISE EXCEPTION 'Buku % tidak tersedia (status: %).', v_copy.inventory_code, v_copy.status;
    END IF;

    INSERT INTO public.loan_items (loan_id, copy_id)
    VALUES (v_loan.id, v_copy.id);

    UPDATE public.book_copies
    SET status = 'borrowed'
    WHERE id = v_copy.id;
  END LOOP;

  IF p_request_id IS NOT NULL THEN
    UPDATE public.borrow_requests
    SET status = 'fulfilled'
    WHERE id = p_request_id;
  END IF;

  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_processed_by,
    'loan.checked_out',
    'loan',
    v_loan.id::text,
    jsonb_build_object(
      'loan_code', v_loan.loan_code,
      'member_number', v_profile.member_number,
      'copy_count', array_length(p_copy_ids, 1),
      'request_id', p_request_id
    )
  );

  RETURN jsonb_build_object('loan', to_jsonb(v_loan));
END;
$$;

-- 8.4 Return book by inventory barcode atomically
CREATE OR REPLACE FUNCTION public.rpc_return_book(
  p_inventory_code text,
  p_condition text,
  p_processed_by uuid,
  p_notes text DEFAULT '',
  p_fine_amount numeric DEFAULT 0,
  p_fine_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_copy public.book_copies;
  v_item public.loan_items;
  v_loan public.loans;
  v_return public.returns;
  v_remaining integer;
  v_new_copy_status text;
  v_fine public.fines;
BEGIN
  IF p_condition NOT IN ('baik', 'rusak', 'hilang') THEN
    RAISE EXCEPTION 'Kondisi pengembalian tidak valid: %', p_condition;
  END IF;

  SELECT * INTO v_copy
  FROM public.book_copies
  WHERE upper(inventory_code) = upper(trim(p_inventory_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Barcode buku tidak ditemukan: %', p_inventory_code;
  END IF;

  SELECT * INTO v_item
  FROM public.loan_items
  WHERE copy_id = v_copy.id AND returned_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Buku % tidak sedang dipinjam.', v_copy.inventory_code;
  END IF;

  SELECT * INTO v_loan FROM public.loans WHERE id = v_item.loan_id FOR UPDATE;

  v_new_copy_status := CASE
    WHEN p_condition = 'baik' THEN 'available'
    WHEN p_condition = 'rusak' THEN 'maintenance'
    ELSE 'lost'
  END;

  UPDATE public.loan_items
  SET returned_at = now(), return_condition = p_condition
  WHERE id = v_item.id
  RETURNING * INTO v_item;

  INSERT INTO public.returns (loan_item_id, processed_by, condition, notes)
  VALUES (v_item.id, p_processed_by, p_condition, trim(coalesce(p_notes, '')))
  RETURNING * INTO v_return;

  UPDATE public.book_copies
  SET status = v_new_copy_status, condition = p_condition
  WHERE id = v_copy.id
  RETURNING * INTO v_copy;

  IF coalesce(p_fine_amount, 0) > 0 THEN
    INSERT INTO public.fines (loan_item_id, user_id, amount, reason, status)
    VALUES (
      v_item.id,
      v_loan.user_id,
      p_fine_amount,
      coalesce(nullif(trim(p_fine_reason), ''), 'Denda pengembalian'),
      'unpaid'
    )
    RETURNING * INTO v_fine;
  END IF;

  SELECT count(*) INTO v_remaining
  FROM public.loan_items
  WHERE loan_id = v_loan.id AND returned_at IS NULL;

  IF v_remaining = 0 THEN
    UPDATE public.loans
    SET status = 'completed'
    WHERE id = v_loan.id
    RETURNING * INTO v_loan;
  END IF;

  INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_processed_by,
    'loan.item_returned',
    'return',
    v_return.id::text,
    jsonb_build_object(
      'loan_code', v_loan.loan_code,
      'inventory_code', v_copy.inventory_code,
      'condition', p_condition,
      'new_copy_status', v_new_copy_status
    )
  );

  RETURN jsonb_build_object(
    'return', to_jsonb(v_return),
    'copy', to_jsonb(v_copy),
    'loan', to_jsonb(v_loan),
    'fine', CASE WHEN v_fine.id IS NOT NULL THEN to_jsonb(v_fine) ELSE NULL END
  );
END;
$$;

-- Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.rpc_create_member_profile(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_add_book_copies(uuid, integer, text, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_checkout_loan(uuid, uuid[], uuid, timestamptz, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.rpc_return_book(text, text, uuid, text, numeric, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.rpc_create_member_profile(uuid, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_add_book_copies(uuid, integer, text, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_checkout_loan(uuid, uuid[], uuid, timestamptz, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.rpc_return_book(text, text, uuid, text, numeric, text) TO service_role;
