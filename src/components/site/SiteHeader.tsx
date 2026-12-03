import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, BedDouble, Building2, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Public site header: white, quiet, information-first (marketplace style). */
export default function SiteHeader({ className }: { className?: string }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const first = (user?.user_metadata?.first_name as string | undefined)?.trim() || user?.email?.split('@')[0] || '';

  const nav = [
    { to: '/explore', label: 'Stays', Icon: BedDouble },
    { to: '/#how-it-works', label: 'How offers work', Icon: HelpCircle },
    { to: '/business/register', label: 'List your property', Icon: Building2 },
  ];

  const go = (to: string) => { setOpen(false); navigate(to); };

  return (
    <header className={cn('sticky top-0 z-40 border-b border-[#E4E7EC] bg-white', className)}>
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" aria-label="findastay home" className="flex flex-none items-center">
          <img src="/brand/findastay-wordmark-navy.svg" alt="findastay" className="h-7 w-auto" draggable={false} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="rounded-md px-3 py-2 text-sm font-medium text-[#1E2A4A] hover:bg-[#F2F4F7]">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-[#D0D5DD] py-1 pl-1 pr-3 text-sm font-semibold text-[#1E2A4A] hover:bg-[#F9FAFB]">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#1E2A4A] text-xs font-bold text-white">
                  {(first || 'U').charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[8rem] truncate sm:inline">{first || 'Account'}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/offers')}>My offers</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/trips')}>Upcoming trips</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/watchlist')}>Watchlist</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/messages')}>Messages</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/dashboard')}>Dashboard</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/profile')}>Profile</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={async () => { await signOut(); navigate('/'); }}>Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link to="/auth?mode=signup&intent=traveller" className="hidden rounded-md border border-[#1E2A4A] px-3.5 py-2 text-sm font-semibold text-[#1E2A4A] hover:bg-[#F2F4F7] sm:inline-block">
                Register
              </Link>
              <Link to="/auth?mode=login" className="rounded-md bg-[#1E2A4A] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#2A3A63]">
                Sign in
              </Link>
            </>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className="grid h-9 w-9 place-items-center rounded-md text-[#1E2A4A] hover:bg-[#F2F4F7] md:hidden" aria-label="Menu">
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-white">
              <img src="/brand/findastay-wordmark-navy.svg" alt="findastay" className="mb-6 h-7 w-auto" />
              <div className="flex flex-col gap-1">
                {nav.map((n) => (
                  <button key={n.to} onClick={() => go(n.to)} className="flex items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium text-[#1E2A4A] hover:bg-[#F2F4F7]">
                    <n.Icon className="h-4 w-4" /> {n.label}
                  </button>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
