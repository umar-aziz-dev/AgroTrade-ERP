ALTER TABLE products
  ADD COLUMN IF NOT EXISTS minimum_stock_level numeric(12,2);
