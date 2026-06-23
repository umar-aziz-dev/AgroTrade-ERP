-- Seed business settings keys (use INSERT ... ON CONFLICT DO NOTHING so re-running is safe)
INSERT INTO settings (key, value) VALUES
  ('business_name',     '')  ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES
  ('business_address',  '')  ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES
  ('business_phone',    '')  ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES
  ('business_logo_url', '')  ON CONFLICT (key) DO NOTHING;
