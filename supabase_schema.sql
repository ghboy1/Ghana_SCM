-- ============================================================
-- Ghana SCM — Supabase Schema
-- Run this in the Supabase SQL Editor for your project
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- SUPPLIERS
-- ============================================================
CREATE TABLE IF NOT EXISTS suppliers (
  id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name            TEXT NOT NULL,
  contact_person  TEXT,
  email           TEXT,
  phone           TEXT,
  address         TEXT,
  country         TEXT DEFAULT 'Ghana',
  status          TEXT DEFAULT 'Active' CHECK (status IN ('Active','Inactive','Blacklisted')),
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name            TEXT NOT NULL,
  sku             TEXT UNIQUE,
  category        TEXT,
  unit_of_measure TEXT DEFAULT 'Pcs',
  unit_price      NUMERIC(12,2) DEFAULT 0,
  reorder_level   INTEGER DEFAULT 10,
  description     TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- WAREHOUSES
-- ============================================================
CREATE TABLE IF NOT EXISTS warehouses (
  id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name            TEXT NOT NULL,
  location        TEXT,
  capacity        INTEGER,
  manager_name    TEXT,
  phone           TEXT,
  status          TEXT DEFAULT 'Active' CHECK (status IN ('Active','Inactive','Under Maintenance')),
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INVENTORY (stock levels per product per warehouse)
-- ============================================================
CREATE TABLE IF NOT EXISTS inventory (
  id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  product_id      UUID REFERENCES products(id) ON DELETE CASCADE,
  warehouse_id    UUID REFERENCES warehouses(id) ON DELETE CASCADE,
  quantity        INTEGER DEFAULT 0,
  last_updated    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (product_id, warehouse_id)
);

-- ============================================================
-- PURCHASE ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS purchase_orders (
  id                  UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  reference_no        TEXT UNIQUE NOT NULL,
  supplier_id         UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  order_date          DATE DEFAULT CURRENT_DATE,
  expected_delivery   DATE,
  status              TEXT DEFAULT 'Draft' CHECK (status IN ('Draft','Pending','Approved','Delivered','Cancelled')),
  total_amount        NUMERIC(14,2) DEFAULT 0,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PURCHASE ORDER LINE ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS purchase_order_items (
  id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  po_id       UUID REFERENCES purchase_orders(id) ON DELETE CASCADE,
  product_id  UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity    INTEGER NOT NULL,
  unit_price  NUMERIC(12,2) NOT NULL,
  total_price NUMERIC(14,2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);

-- ============================================================
-- SHIPMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS shipments (
  id              UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  reference_no    TEXT UNIQUE NOT NULL,
  type            TEXT DEFAULT 'Inbound' CHECK (type IN ('Inbound','Outbound')),
  status          TEXT DEFAULT 'Pending' CHECK (status IN ('Pending','Dispatched','In Transit','Delivered','Cancelled')),
  origin          TEXT,
  destination     TEXT,
  carrier         TEXT,
  tracking_no     TEXT,
  dispatch_date   DATE,
  arrival_date    DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_log (
  id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id     UUID,
  action      TEXT,
  entity      TEXT,
  entity_id   TEXT,
  details     JSONB,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (enable for all tables)
-- ============================================================
ALTER TABLE suppliers           ENABLE ROW LEVEL SECURITY;
ALTER TABLE products            ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouses          ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory           ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders     ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments           ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log           ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users full access (adjust per role if needed)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['suppliers','products','warehouses','inventory',
                              'purchase_orders','purchase_order_items','shipments','audit_log']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "allow_auth_%s" ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "allow_auth_%s" ON %I FOR ALL TO authenticated USING (true) WITH CHECK (true);',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- ============================================================
-- SAMPLE DATA (optional — remove for production)
-- ============================================================
INSERT INTO warehouses (name, location, capacity, manager_name, status) VALUES
  ('Accra Central Warehouse',  'Accra, Greater Accra',  5000, 'Kofi Mensah',    'Active'),
  ('Kumasi Distribution Hub',  'Kumasi, Ashanti',       3000, 'Akosua Boateng', 'Active'),
  ('Takoradi Port Warehouse',  'Takoradi, Western',     8000, 'Kweku Ansah',    'Active')
ON CONFLICT DO NOTHING;

INSERT INTO suppliers (name, contact_person, email, phone, country, status) VALUES
  ('Goldfields Supply Ltd',    'Emmanuel Tetteh', 'etetteh@goldfields.com.gh',    '+233 24 123 4567', 'Ghana',   'Active'),
  ('Accra Industrial Goods',   'Abena Owusu',     'aowusu@accraind.com',          '+233 20 987 6543', 'Ghana',   'Active'),
  ('Lagos Import Merchants',   'Chidi Okafor',    'chidi@lagosimport.com.ng',     '+234 80 111 2222', 'Nigeria', 'Active'),
  ('China Agri Exports Co.',   'Zhang Wei',       'zhangwei@chinaagri.cn',        '+86 137 0000 1111','China',   'Active')
ON CONFLICT DO NOTHING;

INSERT INTO products (name, sku, category, unit_of_measure, unit_price, reorder_level) VALUES
  ('Rice (50kg bag)',        'RIC-50KG',  'Food Commodities',    'Bags',    250.00, 50),
  ('Cement (50kg bag)',      'CEM-50KG',  'Construction',        'Bags',    80.00,  100),
  ('Palm Oil (20L)',         'POL-20L',   'Food Commodities',    'Litres',  180.00, 30),
  ('Steel Rod (12mm)',       'STL-12MM',  'Construction',        'Pcs',     45.00,  200),
  ('Maize (100kg bag)',      'MAZ-100',   'Food Commodities',    'Bags',    180.00, 40),
  ('Electrical Cable (50m)', 'ELC-50M',   'Electrical',         'Metres',  320.00, 20),
  ('Plywood Sheet (4x8ft)', 'PLY-48',    'Construction',        'Pcs',     95.00,  50),
  ('Cooking Gas (12kg)',     'GAS-12KG',  'Energy',              'Kg',      175.00, 30)
ON CONFLICT DO NOTHING;
