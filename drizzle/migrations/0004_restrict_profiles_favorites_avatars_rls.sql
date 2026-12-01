-- Restrict profiles SELECT policy to the profile owner
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Restrict series_favoritas SELECT access to the owner only (no anonymous reads)
REVOKE SELECT ON public.series_favoritas FROM anon;

DROP POLICY IF EXISTS "Public can view series_favoritas" ON public.series_favoritas;

CREATE POLICY "Users can view own series_favoritas"
  ON public.series_favoritas
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Restrict avatars storage SELECT policy to the file owner
DROP POLICY IF EXISTS "Authenticated users can view avatars" ON storage.objects;

CREATE POLICY "Users can view own avatar"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND owner_id = (select auth.uid()::text)
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );