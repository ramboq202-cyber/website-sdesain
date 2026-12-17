GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

GRANT SELECT ON TABLE
  public.banners,
  public.blog_posts,
  public.categories,
  public.faqs,
  public.outlets,
  public.page_sections,
  public.pages,
  public.portfolio_projects,
  public.product_categories,
  public.product_images,
  public.product_option_values,
  public.product_options,
  public.product_variants,
  public.products,
  public.reviews
TO anon;
