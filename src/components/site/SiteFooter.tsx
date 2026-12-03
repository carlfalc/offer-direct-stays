import { Link } from 'react-router-dom';

const cols: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: 'New Zealand',
    links: [
      { to: '/explore?country=NZ&city=Auckland', label: 'Auckland' },
      { to: '/explore?country=NZ&city=Queenstown', label: 'Queenstown' },
      { to: '/explore?country=NZ&city=Wellington', label: 'Wellington' },
      { to: '/explore?country=NZ&city=Rotorua', label: 'Rotorua' },
      { to: '/explore?country=NZ&city=Whanganui', label: 'Whanganui' },
    ],
  },
  {
    title: 'Australia',
    links: [
      { to: '/explore?country=AU&city=Sydney', label: 'Sydney' },
      { to: '/explore?country=AU&city=Melbourne', label: 'Melbourne' },
      { to: '/explore?country=AU&city=Gold%20Coast', label: 'Gold Coast' },
      { to: '/explore?country=AU&city=Byron%20Bay', label: 'Byron Bay' },
      { to: '/explore?country=AU&city=Noosa', label: 'Noosa' },
    ],
  },
  {
    title: 'Travellers',
    links: [
      { to: '/#how-it-works', label: 'How offers work' },
      { to: '/#fees', label: 'Fees' },
      { to: '/faq', label: 'FAQ' },
      { to: '/auth?mode=signup&intent=traveller', label: 'Create an account' },
    ],
  },
  {
    title: 'Properties',
    links: [
      { to: '/business/register', label: 'List your property' },
      { to: '/business/register', label: 'Claim your free listing' },
      { to: '/auth?mode=login', label: 'Owner sign in' },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-[#E4E7EC] bg-[#F7F8FA] text-[#1E2A4A]">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <img src="/brand/findastay-wordmark-navy.svg" alt="findastay" className="h-7 w-auto" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#475467]">
            Stays across New Zealand and Australia. Make an offer, deal with the property direct.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="text-sm font-semibold">{c.title}</h4>
            <ul className="mt-3 space-y-2">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-[#475467] hover:text-[#1E2A4A] hover:underline">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#E4E7EC]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-[#667085] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} findastay. The findastay logo is a registered trade mark in New Zealand.</span>
          <Link to="/photo-credits" className="hover:underline">Destination photo credits</Link>
        </div>
      </div>
    </footer>
  );
}
