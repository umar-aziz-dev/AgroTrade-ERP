-- Top products by sales revenue in a date range
CREATE OR REPLACE FUNCTION get_top_products_by_sales(
  from_date date,
  to_date   date,
  limit_n   int DEFAULT 5
)
RETURNS TABLE (
  product_id   uuid,
  product_name text,
  total_qty    numeric,
  total_revenue numeric
)
LANGUAGE sql STABLE AS $$
  SELECT
    p.id            AS product_id,
    p.name          AS product_name,
    SUM(si.quantity)   AS total_qty,
    SUM(si.line_total) AS total_revenue
  FROM sale_items si
  JOIN products   p  ON p.id = si.product_id
  JOIN sales      s  ON s.id = si.sale_id
  WHERE s.is_voided = false
    AND s.sale_date BETWEEN from_date AND to_date
  GROUP BY p.id, p.name
  ORDER BY total_revenue DESC
  LIMIT limit_n;
$$;

-- Sales and purchases totals per company in a date range
CREATE OR REPLACE FUNCTION get_company_analytics(
  from_date date,
  to_date   date
)
RETURNS TABLE (
  company_id      uuid,
  company_name    text,
  total_purchases numeric,
  total_sales     numeric
)
LANGUAGE sql STABLE AS $$
  SELECT
    c.id AS company_id,
    c.name AS company_name,
    COALESCE(p_agg.total_purchases, 0) AS total_purchases,
    COALESCE(s_agg.total_sales, 0)     AS total_sales
  FROM companies c
  LEFT JOIN (
    SELECT company_id, SUM(total_amount) AS total_purchases
    FROM purchases
    WHERE is_voided = false
      AND purchase_date BETWEEN from_date AND to_date
      AND company_id IS NOT NULL
    GROUP BY company_id
  ) p_agg ON p_agg.company_id = c.id
  LEFT JOIN (
    SELECT pi_inner.company_id, SUM(si_inner.line_total) AS total_sales
    FROM sale_items si_inner
    JOIN products pi_p ON pi_p.id = si_inner.product_id
    JOIN (
      SELECT p2.id AS product_id, p2.company_id
      FROM products p2
      WHERE p2.company_id IS NOT NULL
    ) pi_inner ON pi_inner.product_id = si_inner.product_id
    JOIN sales s_inner ON s_inner.id = si_inner.sale_id
    WHERE s_inner.is_voided = false
      AND s_inner.sale_date BETWEEN from_date AND to_date
    GROUP BY pi_inner.company_id
  ) s_agg ON s_agg.company_id = c.id
  WHERE c.is_active = true
    AND (p_agg.total_purchases IS NOT NULL OR s_agg.total_sales IS NOT NULL)
  ORDER BY (COALESCE(p_agg.total_purchases, 0) + COALESCE(s_agg.total_sales, 0)) DESC;
$$;

-- Monthly aggregates for sales and purchases (last 12 months)
CREATE OR REPLACE FUNCTION get_monthly_totals(months_back int DEFAULT 12)
RETURNS TABLE (
  month_label text,
  total_sales     numeric,
  total_purchases numeric
)
LANGUAGE sql STABLE AS $$
  WITH months AS (
    SELECT generate_series(
      date_trunc('month', now()) - ((months_back - 1) || ' months')::interval,
      date_trunc('month', now()),
      '1 month'::interval
    ) AS month_start
  ),
  sales_agg AS (
    SELECT date_trunc('month', sale_date::timestamptz) AS month_start,
           SUM(total_amount) AS total
    FROM sales
    WHERE is_voided = false
    GROUP BY 1
  ),
  purchases_agg AS (
    SELECT date_trunc('month', purchase_date::timestamptz) AS month_start,
           SUM(total_amount) AS total
    FROM purchases
    WHERE is_voided = false
    GROUP BY 1
  )
  SELECT
    to_char(m.month_start, 'Mon YY') AS month_label,
    COALESCE(s.total, 0) AS total_sales,
    COALESCE(p.total, 0) AS total_purchases
  FROM months m
  LEFT JOIN sales_agg     s ON s.month_start = m.month_start
  LEFT JOIN purchases_agg p ON p.month_start = m.month_start
  ORDER BY m.month_start;
$$;
