import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import PublicLayout from '@/components/site/PublicLayout';
import SearchBar from '@/components/site/SearchBar';
import { criteriaToQuery, defaultCriteria } from '@/components/site/searchParams';
import { FEE_BANDS, FEE_BANDS_LABEL } from '@/lib/fees';
import { destPhoto } from '@/components/site/destinationPhotos';
import { Handshake, CreditCard, BadgeCheck, MessageSquareLock, MapPin, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

type Dest = { slug: string; name: string; region: string; country: 'NZ' | 'AU' };
const DESTS: Dest[] = [
  { slug: 'queenstown', name: 'Queenstown', region: 'Otago', country: 'NZ' },
  { slug: 'auckland', name: 'Auckland', region: 'Auckland', country: 'NZ' },
  { slug: 'wellington', name: 'Wellington', region: 'Wellington', country: 'NZ' },
  { slug: 'whanganui', name: 'Whanganui', region: 'Manawatū-Whanganui', country: 'NZ' },
  { slug: 'wanaka', name: 'Wānaka', region: 'Otago', country: 'NZ' },
  { slug: 'sydney', name: 'Sydney', region: 'New South Wales', country: 'AU' },
  { slug: 'gold-coast', name: 'Gold Coast', region: 'Queensland', country: 'AU' },
  { slug: 'melbourne', name: 'Melbourne', region: 'Victoria', country: 'AU' },
  { slug: 'byron-bay', name: 'Byron Bay', region: 'New South Wales', country: 'AU' },
  { slug: 'noosa', name: 'Noosa', region: 'Queensland', country: 'AU' },
];

type LiveListing = { liteapi_hotel_id: string; name: string | null; city: string | null; country: string | null; thumbnail: string | null };

const TRUST = [
  { Icon: Handshake, title: 'Deal direct', text: 'Your booking is with the property itself — no middleman.' },
  { Icon: CreditCard, title: 'No card holds', text: 'Nothing is held on your card while you wait for an answer.' },
  { Icon: BadgeCheck, title: 'Fee only if accepted', text: 'A small fixed commitment fee, charged only when a property says yes.' },
  { Icon: MessageSquareLock, title: 'Private chat', text: 'Message the property in-app. Contact details stay masked.' },
];

const STEPS = [
  { n: 1, title: 'Search and pick a stay', text: 'Browse hotels, motels, lodges and holiday homes, with photos, reviews and a guide price.' },
  { n: 2, title: 'Make your offer', text: 'Choose a room and say what you’d like to pay per night for your dates.' },
  { n: 3, title: 'The property answers', text: 'Offers at or above a property’s auto-accept price are accepted in minutes. Others get a reply — accept, counter or pass — within 24 hours.' },
  { n: 4, title: 'Confirm and you’re booked', text: 'You have 1 hour to confirm an accepted offer. Pay the commitment fee, then pay the property direct.' },
];

const FAQ = [
  { q: 'Is my offer a booking?', a: 'Not until it’s accepted and you confirm. If the property accepts, you have 1 hour to confirm and pay the commitment fee. Every offer closes within 24 hours at most.' },
  { q: 'What does findastay cost?', a: `Searching and making offers is free. You pay one small, fixed, non-refundable commitment fee only when a property accepts and you confirm (${FEE_BANDS_LABEL} by stay total; NZ$ for New Zealand stays, A$ for Australian stays). There are no card holds and no booking commission.` },
  { q: 'How do I pay for the stay?', a: 'You pay the property direct, using the payment terms shown on its listing (for example, pay on arrival).' },
  { q: 'Why do some places say “Not taking offers yet”?', a: 'We show every stay in an area so you can compare. Places that have claimed their free listing can take offers — tap “Nudge them” and we’ll invite the owner.' },
];

export default function Home() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'NZ' | 'AU'>('NZ');
  const [live, setLive] = useState<LiveListing[]>([]);

  useEffect(() => {
    document.title = 'findastay — make an offer on stays in New Zealand & Australia';
    supabase
      .from('fs_listings' as any)
      .select('liteapi_hotel_id,name,city,country,thumbnail')
      .eq('status', 'active')
      .not('published_at', 'is', null)
      .limit(8)
      .then(({ data }) => setLive(((data as LiveListing[]) || []).filter((l) => l.liteapi_hotel_id)));
  }, []);

  const go = (c: ReturnType<typeof defaultCriteria>) => navigate(`/explore?${criteriaToQuery(c)}`);
  const goCity = (d: { name: string; country: 'NZ' | 'AU' }) => go({ ...defaultCriteria(), city: d.name, country: d.country });
  const dests = DESTS.filter((d) => d.country === tab);

  return (
    <PublicLayout>
      {/* HERO — real photography, search first */}
      <section className="relative isolate">
        <img src="/hero-business.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#101828]/55 via-[#101828]/25 to-[#101828]/60" />
        <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl">
            Stays across New Zealand and Australia, at a price you choose
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Make an offer on hotels, motels, lodges and holiday homes. The property accepts, counters or passes — and you deal with them direct.
          </p>
          <div className="mt-8 rounded-2xl border border-white/40 bg-white/20 p-2.5 backdrop-blur-md">
            <SearchBar initial={defaultCriteria()} onSearch={go} />
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white">
            {['Free to search and make offers', 'No card holds', 'Pay the property direct'].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4" /> {t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {TRUST.map(({ Icon, title, text }) => (
            <div key={title} className="flex gap-3">
              <Icon className="mt-0.5 h-6 w-6 flex-none text-[#1E2A4A]" strokeWidth={1.75} />
              <div>
                <div className="font-semibold text-[#1E2A4A]">{title}</div>
                <p className="mt-0.5 text-sm text-[#475467]">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BROWSE BY TYPE */}
      <section className="mx-auto w-full max-w-7xl px-4 pt-12 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-[#101828]">Browse by property type</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            { id: 'homes', title: 'Homes & apartments', text: 'Holiday homes, baches, cabins and apartments', img: '/hero-traveller.jpg' },
            { id: 'hotels', title: 'Hotels, motels & lodges', text: 'Motor lodges, boutique hotels and resorts', img: destPhoto('queenstown') },
          ].map((t) => (
            <Link key={t.id} to={`/explore?${criteriaToQuery({ ...defaultCriteria(), city: 'Whanganui' })}&type=${t.id}`}
              className="group overflow-hidden rounded-xl border border-[#E4E7EC] bg-white transition hover:shadow-lg">
              <div className="aspect-[16/7] overflow-hidden bg-[#F2F4F7]">
                <img src={t.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
              </div>
              <div className="flex items-center justify-between p-4">
                <div>
                  <div className="text-lg font-semibold text-[#1E2A4A]">{t.title}</div>
                  <div className="text-sm text-[#475467]">{t.text}</div>
                </div>
                <ChevronRight className="h-5 w-5 text-[#667085]" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* LIVE LISTINGS (real data) */}
      {live.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-12 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#101828]">Taking offers now</h2>
              <p className="mt-1 text-[#475467]">These properties have claimed their listing and answer offers directly.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {live.map((l) => (
              <Link key={l.liteapi_hotel_id} to={`/stay/${l.liteapi_hotel_id}`}
                className="group overflow-hidden rounded-xl border border-[#E4E7EC] bg-white transition hover:shadow-lg">
                <div className="aspect-[4/3] overflow-hidden bg-[#F2F4F7]">
                  {l.thumbnail && <img src={l.thumbnail.replace('/thumbnail/', '/')} alt={l.name || ''} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
                </div>
                <div className="p-4">
                  <div className="font-semibold text-[#1E2A4A]">{l.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 text-sm text-[#475467]"><MapPin className="h-3.5 w-3.5" /> {l.city}{l.country ? `, ${l.country === 'AU' ? 'Australia' : 'New Zealand'}` : ''}</div>
                  <div className="mt-3 inline-flex items-center gap-1 rounded bg-[#ECFDF3] px-2 py-0.5 text-xs font-semibold text-[#067647]">
                    <BadgeCheck className="h-3.5 w-3.5" /> Open to offers
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* DESTINATIONS */}
      <section className="mx-auto w-full max-w-7xl px-4 pt-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#101828]">Popular destinations</h2>
            <p className="mt-1 text-[#475467]">Prices shown in local currency — NZ$ in New Zealand, A$ in Australia.</p>
          </div>
          <div className="inline-flex rounded-lg border border-[#D0D5DD] p-1">
            {(['NZ', 'AU'] as const).map((c) => (
              <button key={c} onClick={() => setTab(c)}
                className={cn('rounded-md px-4 py-1.5 text-sm font-semibold', tab === c ? 'bg-[#1E2A4A] text-white' : 'text-[#1E2A4A] hover:bg-[#F2F4F7]')}>
                {c === 'NZ' ? 'New Zealand' : 'Australia'}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-6">
          {dests.map((d, i) => (
            <button key={d.slug} onClick={() => goCity(d)}
              className={cn('group relative overflow-hidden rounded-xl bg-[#F2F4F7] text-left', i < 2 ? 'col-span-2 aspect-[16/9] lg:col-span-3' : 'col-span-1 aspect-[4/3] lg:col-span-2')}>
              <img src={destPhoto(d.slug)} alt={d.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
              <div className="absolute bottom-0 left-0 p-4 text-white">
                <div className="text-xl font-bold">{d.name}</div>
                <div className="text-sm text-white/90">{d.region}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 pt-16 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-[#101828]">How offers work</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-xl border border-[#E4E7EC] p-5">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-[#1E2A4A] text-sm font-bold text-white">{s.n}</div>
              <div className="mt-4 font-semibold text-[#1E2A4A]">{s.title}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475467]">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FEES — buyer basics up front */}
      <section id="fees" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 pt-16 sm:px-6">
        <div className="grid gap-8 rounded-2xl bg-[#F7F8FA] p-6 sm:p-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#101828]">One small fee. Only when it’s a yes.</h2>
            <p className="mt-3 text-[#475467]">
              Searching and making offers is free. When a property accepts and you confirm, you pay one fixed, non-refundable commitment fee. No card holds, no booking commission, and the rest is paid to the property direct.
            </p>
          </div>
          <table className="w-full self-center overflow-hidden rounded-xl bg-white text-left text-sm shadow-sm">
            <thead className="bg-[#1E2A4A] text-white">
              <tr><th className="px-4 py-3 font-semibold">Your stay total</th><th className="px-4 py-3 text-right font-semibold">Commitment fee</th></tr>
            </thead>
            <tbody>
              {FEE_BANDS.map((b) => (
                <tr key={b.label} className="border-t border-[#E4E7EC]">
                  <td className="px-4 py-3 text-[#344054]">{b.label}</td>
                  <td className="px-4 py-3 text-right font-semibold text-[#101828]">${b.fee.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-[#667085] lg:col-start-2">Charged in NZ$ for New Zealand stays and A$ for Australian stays — same amounts.</p>
        </div>
      </section>

      {/* OWNERS */}
      <section className="mx-auto w-full max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid items-center gap-6 overflow-hidden rounded-2xl bg-[#1E2A4A] text-white lg:grid-cols-[1.3fr_1fr]">
          <div className="p-8 sm:p-10">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Own a motel, lodge, hotel or holiday home?</h2>
            <p className="mt-3 max-w-xl text-white/85">Your property may already be on findastay. Claim your free listing to start receiving offers from travellers — and deal with your guests direct.</p>
            <ul className="mt-5 space-y-2 text-sm text-white/90">
              {['Claimed listings appear first in search', 'Set your own guide and auto-accept prices', 'No commission on your bookings'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 flex-none" /> {t}</li>
              ))}
            </ul>
            <Link to="/business/register" className="mt-7 inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 font-semibold text-[#1E2A4A] hover:bg-[#F2F4F7]">
              Claim your free listing <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <img src={destPhoto('whanganui')} alt="" loading="lazy" className="hidden h-full w-full object-cover lg:block" />
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-[#101828]">Questions travellers ask</h2>
        <div className="mt-5 divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC]">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#1E2A4A]">
                {f.q} <ChevronRight className="h-4 w-4 transition group-open:rotate-90" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[#475467]">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 text-sm text-[#475467]">More answers in the <Link to="/faq" className="font-semibold text-[#1E2A4A] underline">full FAQ</Link>.</p>
      </section>
    </PublicLayout>
  );
}
