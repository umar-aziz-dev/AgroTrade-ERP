-- Create public storage bucket for business assets (logo etc.)
INSERT INTO storage.buckets (id, name, public)
VALUES ('business-assets', 'business-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='auth upload business assets'
  ) THEN
    CREATE POLICY "auth upload business assets"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'business-assets');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='auth update business assets'
  ) THEN
    CREATE POLICY "auth update business assets"
      ON storage.objects FOR UPDATE TO authenticated
      USING (bucket_id = 'business-assets');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='auth delete business assets'
  ) THEN
    CREATE POLICY "auth delete business assets"
      ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'business-assets');
  END IF;
END $$;

-- Allow public read
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='public read business assets'
  ) THEN
    CREATE POLICY "public read business assets"
      ON storage.objects FOR SELECT TO public
      USING (bucket_id = 'business-assets');
  END IF;
END $$;
