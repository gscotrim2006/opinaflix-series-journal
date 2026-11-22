import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles"> & { avatarSignedUrl: string | null };

export function profileQueryOptions(userId: string) {
  return queryOptions({
    queryKey: ["profile", userId],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      let avatarSignedUrl: string | null = null;
      if (data.avatar_url) {
        const { data: signed } = await supabase.storage
          .from("avatars")
          .createSignedUrl(data.avatar_url, 60 * 60);
        avatarSignedUrl = signed?.signedUrl ?? null;
      }
      return { ...data, avatarSignedUrl };
    },
  });
}

/** Para onde mandar a pessoa logo após entrar. */
export async function landingPathFor(userId: string): Promise<"/perfil" | "/busca"> {
  const { data } = await supabase.from("profiles").select("username").eq("id", userId).maybeSingle();
  return data?.username ? "/busca" : "/perfil";
}
