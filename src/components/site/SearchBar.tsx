import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MapPin, CalendarDays, Users, Search, Loader2, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SearchCriteria } from '@/components/explore/SearchForm';

/** Popular places, for the destination suggestions list (country is inferred). */
const PLACES: { name: string; country: 'NZ' | 'AU' }[] = [
  { name: 'Auckland', country: 'NZ' }, { name: 'Wellington', country: 'NZ' }, { name: 'Christchurch', country: 'NZ' },
  { name: 'Queenstown', country: 'NZ' }, { name: 'Rotorua', country: 'NZ' }, { name: 'Taupō', country: 'NZ' },
  { name: 'Whanganui', country: 'NZ' }, { name: 'Napier', country: 'NZ' }, { name: 'Nelson', country: 'NZ' },
  { name: 'Wānaka', country: 'NZ' }, { name: 'Tauranga', country: 'NZ' }, { name: 'Dunedin', country: 'NZ' },
  { name: 'New Plymouth', country: 'NZ' }, { name: 'Paihia', country: 'NZ' },
  { name: 'Sydney', country: 'AU' }, { name: 'Melbourne', country: 'AU' }, { name: 'Brisbane', country: 'AU' },
  { name: 'Gold Coast', country: 'AU' }, { name: 'Byron Bay', country: 'AU' }, { name: 'Noosa', country: 'AU' },
  { name: 'Perth', country: 'AU' }, { name: 'Adelaide', country: 'AU' }, { name: 'Hobart', country: 'AU' },
  { name: 'Cairns', country: 'AU' },
];

interface Props {
  initial: SearchCriteria;
  onSearch: (c: SearchCriteria) => void;
  loading?: boolean;
  /** 'hero' sits on a photo; 'strip' sits in the navy band on results pages. */
  variant?: 'hero' | 'strip';
}

function Counter({ label, hint, value, min, max, onChange }: { label: string; hint?: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <div className="text-sm font-semibold text-[#1E2A4A]">{label}</div>
        {hint && <div className="text-xs text-[#667085]">{hint}</div>}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}
          className="grid h-8 w-8 place-items-center rounded-md border border-[#D0D5DD] text-[#1E2A4A] disabled:opacity-30"><Minus className="h-4 w-4" /></button>
        <span className="w-5 text-center text-sm font-semibold tabular-nums">{value}</span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}
          className="grid h-8 w-8 place-items-center rounded-md border border-[#D0D5DD] text-[#1E2A4A] disabled:opacity-30"><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function SearchBar({ initial, onSearch, loading, variant = 'hero' }: Props) {
  const [city, setCity] = useState(initial.city || '');
  const [country, setCountry] = useState<'NZ' | 'AU'>(initial.country || 'NZ');
  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);
  const [adults, setAdults] = useState(initial.adults || 2);
  const [children, setChildren] = useState(initial.children || 0);
  const [childAges, setChildAges] = useState<number[]>(initial.childAges || []);
  const [suggest, setSuggest] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches = PLACES.filter((p) => !city || p.name.toLowerCase().startsWith(city.trim().toLowerCase())).slice(0, 7);

  const setChildCount = (n: number) => {
    setChildren(n);
    setChildAges((a) => { const next = a.slice(0, n); while (next.length < n) next.push(8); return next; });
  };

  const pick = (p: { name: string; country: 'NZ' | 'AU' }) => { setCity(p.name); setCountry(p.country); setSuggest(false); };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = city.trim();
    if (!c) return setError('Where are you going?');
    if (!checkIn || !checkOut || new Date(checkOut) <= new Date(checkIn)) return setError('Check-out must be after check-in.');
    setError(null);
    const known = PLACES.find((p) => p.name.toLowerCase() === c.toLowerCase());
    onSearch({ country: known?.country ?? country, city: c, checkIn, checkOut, adults, children, childAges });
  };

  const nights = checkIn && checkOut ? Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 864e5) : 0;
  const field = 'flex min-w-0 items-center gap-2.5 bg-white px-3.5 text-[#1E2A4A]';
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={submit} className={cn('w-full', variant === 'strip' ? '' : '')}>
      <div className={cn(
        'grid grid-cols-2 gap-[3px] overflow-visible rounded-xl p-[3px] lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto]',
        variant === 'hero' ? 'bg-[#1E2A4A] shadow-[0_12px_40px_-12px_rgba(16,24,40,.45)]' : 'bg-[#4A5A82]',
      )}>
        {/* Where */}
        <div className="relative col-span-2 lg:col-span-1">
          <label className={cn(field, 'h-14 rounded-lg lg:rounded-l-lg lg:rounded-r-none')}>
            <MapPin className="h-5 w-5 flex-none text-[#667085]" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Where</span>
              <input
                value={city}
                onChange={(e) => { setCity(e.target.value); setSuggest(true); }}
                onFocus={() => setSuggest(true)}
                onBlur={() => setTimeout(() => setSuggest(false), 150)}
                placeholder="Town, city or region"
                className="w-full min-w-0 bg-transparent text-[15px] font-semibold outline-none placeholder:font-normal placeholder:text-[#98A2B3]"
                aria-label="Destination"
                autoComplete="off"
              />
            </span>
            <select value={country} onChange={(e) => setCountry(e.target.value as 'NZ' | 'AU')} aria-label="Country"
              className="flex-none rounded border border-[#E4E7EC] bg-white px-1.5 py-1 text-xs font-semibold text-[#1E2A4A] outline-none">
              <option value="NZ">NZ</option>
              <option value="AU">AU</option>
            </select>
          </label>
          {suggest && matches.length > 0 && (
            <ul className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-lg border border-[#E4E7EC] bg-white py-1 shadow-xl">
              {matches.map((p) => (
                <li key={p.name}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)}
                    className="flex w-full items-center gap-3 px-3.5 py-2 text-left text-sm hover:bg-[#F2F4F7]">
                    <MapPin className="h-4 w-4 text-[#667085]" />
                    <span className="font-semibold text-[#1E2A4A]">{p.name}</span>
                    <span className="text-[#667085]">{p.country === 'NZ' ? 'New Zealand' : 'Australia'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Dates */}
        <label className={cn(field, 'h-14 rounded-lg lg:rounded-none')}>
          <CalendarDays className="h-5 w-5 flex-none text-[#667085]" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Check-in</span>
            <input type="date" min={today} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} aria-label="Check-in date"
              className="w-full min-w-0 bg-transparent text-[15px] font-semibold outline-none" />
          </span>
        </label>
        <label className={cn(field, 'h-14 rounded-lg lg:rounded-none')}>
          <CalendarDays className="h-5 w-5 flex-none text-[#667085]" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Check-out<span className="hidden sm:inline">{nights > 0 ? ` · ${nights} night${nights === 1 ? '' : 's'}` : ''}</span></span>
            <input type="date" min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} aria-label="Check-out date"
              className="w-full min-w-0 bg-transparent text-[15px] font-semibold outline-none" />
          </span>
        </label>

        {/* Guests */}
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={cn(field, 'col-span-2 h-14 rounded-lg text-left lg:col-span-1 lg:rounded-none')}>
              <Users className="h-5 w-5 flex-none text-[#667085]" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Guests</span>
                <span className="truncate text-[15px] font-semibold">
                  {adults} adult{adults === 1 ? '' : 's'}{children ? ` · ${children} child${children === 1 ? '' : 'ren'}` : ''}
                </span>
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 bg-white p-4">
            <Counter label="Adults" hint="18 or over" value={adults} min={1} max={16} onChange={setAdults} />
            <Counter label="Children" hint="0–17" value={children} min={0} max={10} onChange={setChildCount} />
            {children > 0 && (
              <div className="mt-2 border-t border-[#E4E7EC] pt-3">
                <div className="text-xs font-semibold text-[#475467]">Age of each child at check-out</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {childAges.map((age, i) => (
                    <select key={i} value={age} aria-label={`Child ${i + 1} age`}
                      onChange={(e) => setChildAges((a) => a.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                      className="rounded-md border border-[#D0D5DD] bg-white px-2 py-1 text-sm">
                      {Array.from({ length: 18 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  ))}
                </div>
              </div>
            )}
          </PopoverContent>
        </Popover>

        <button type="submit" disabled={loading}
          className="col-span-2 flex h-14 items-center justify-center gap-2 rounded-lg bg-[#1E2A4A] lg:col-span-1 px-7 text-base font-semibold text-white ring-1 ring-inset ring-white/20 transition hover:bg-[#2A3A63] disabled:opacity-70 lg:rounded-l-none">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
          Search
        </button>
      </div>
      {error && <p className={cn('mt-2 text-sm font-medium', variant === 'hero' ? 'text-white drop-shadow' : 'text-white')}>{error}</p>}
    </form>
  );
}
