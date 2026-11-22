import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppHeader } from "@/components/opinaflix/AppHeader";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  return (
    <div className="min-h-screen bg-background">
      <AppHeader userId={user.id} email={user.email} />
      <Outlet />
    </div>
  );
}
