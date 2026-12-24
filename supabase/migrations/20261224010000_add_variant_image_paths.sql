-- Additive change only: store one or more gallery image paths on each existing option value.
-- Existing products, options, pricing, orders, and checkout data remain unchanged.
ALTER TABLE public.product_option_values
  ADD COLUMN IF NOT EXISTS image_paths text[] NOT NULL DEFAULT '{}'::text[];
