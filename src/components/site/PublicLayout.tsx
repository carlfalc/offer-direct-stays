import { ReactNode } from 'react';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

/** Shell for public traveller pages (home, search results, stay pages). */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="fas-site flex min-h-screen flex-col bg-white font-sans text-[#101828] antialiased">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
