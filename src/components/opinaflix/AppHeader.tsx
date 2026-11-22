import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Search, UserRound } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/profile";
import { Logo } from "./Logo";
import { UserAvatar } from "./UserAvatar";

const navLinkClass =
  "relative px-1 py-1 text-[15px] text-header-foreground/80 transition-colors hover:text-header-foreground";
const activeClass =
  "font-semibold text-header-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-header-foreground";

export function AppHeader({ userId, email }: { userId: string; email: string | undefined }) {
  const { data: profile } = useQuery(profileQueryOptions(userId));
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const displayName = profile?.username ?? email ?? "";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-header/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 md:px-6">
        <Link to="/busca" aria-label="OpinaFlix — buscar séries">
          <Logo className="text-3xl md:text-4xl" />
        </Link>
        <nav className="ml-auto flex items-center gap-5 md:gap-7" aria-label="Principal">
          <Link to="/busca" search={{}} className={navLinkClass} activeProps={{ className: activeClass }}>
            Buscar
          </Link>
          <Link to="/perfil" className={navLinkClass} activeProps={{ className: activeClass }}>
            Perfil
          </Link>
        </nav>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Menu da conta"
          >
            <UserAvatar src={profile?.avatarSignedUrl} name={displayName} className="size-10 text-xl" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="truncate font-normal">
              {profile?.username ? (
                <span className="font-semibold">@{profile.username}</span>
              ) : (
                <span className="text-muted-foreground">{email}</span>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/perfil">
                <UserRound /> Meu perfil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/busca" search={{}}>
                <Search /> Buscar séries
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void handleSignOut()}>
              <LogOut /> Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
