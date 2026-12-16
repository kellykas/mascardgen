CREATE TABLE public.saved_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'Untitled card',
  card_data jsonb NOT NULL,
  design_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX saved_cards_user_updated_idx ON public.saved_cards (user_id, updated_at desc);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_cards TO authenticated;
GRANT ALL ON public.saved_cards TO service_role;

ALTER TABLE public.saved_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own saved cards"
ON public.saved_cards FOR SELECT TO authenticated
USING (user_id = (select auth.uid()));

CREATE POLICY "Users can create their own saved cards"
ON public.saved_cards FOR INSERT TO authenticated
WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can update their own saved cards"
ON public.saved_cards FOR UPDATE TO authenticated
USING (user_id = (select auth.uid()))
WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can delete their own saved cards"
ON public.saved_cards FOR DELETE TO authenticated
USING (user_id = (select auth.uid()));

CREATE POLICY "Users can read their own card assets"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'card-assets'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "Users can upload their own card assets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'card-assets'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "Users can update their own card assets"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'card-assets'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
)
WITH CHECK (
  bucket_id = 'card-assets'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);

CREATE POLICY "Users can delete their own card assets"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'card-assets'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);