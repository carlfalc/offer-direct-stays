import type { SearchCriteria } from '@/components/explore/SearchForm';

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function defaultCriteria(): SearchCriteria {
  return {
    country: 'NZ', city: '',
    checkIn: iso(new Date(Date.now() + 14 * 864e5)),
    checkOut: iso(new Date(Date.now() + 16 * 864e5)),
    adults: 2, children: 0, childAges: [],
  };
}

/** Search criteria <-> URL query string, so searches are shareable/bookmarkable. */
export function criteriaToQuery(c: SearchCriteria): string {
  const q = new URLSearchParams();
  q.set('country', c.country);
  if (c.city) q.set('city', c.city);
  if (c.checkIn) q.set('checkIn', c.checkIn);
  if (c.checkOut) q.set('checkOut', c.checkOut);
  q.set('adults', String(c.adults));
  if (c.children) q.set('children', String(c.children));
  if (c.childAges?.length) q.set('ages', c.childAges.join(','));
  return q.toString();
}

export function criteriaFromQuery(search: string): SearchCriteria | null {
  const q = new URLSearchParams(search);
  const city = q.get('city');
  if (!city) return null;
  const d = defaultCriteria();
  const children = Math.max(0, Math.min(10, Number(q.get('children')) || 0));
  const ages = (q.get('ages') || '').split(',').filter(Boolean).map((a) => Math.max(0, Math.min(17, Number(a) || 0)));
  while (ages.length < children) ages.push(8);
  return {
    country: q.get('country') === 'AU' ? 'AU' : 'NZ',
    city,
    checkIn: q.get('checkIn') || d.checkIn,
    checkOut: q.get('checkOut') || d.checkOut,
    adults: Math.max(1, Math.min(16, Number(q.get('adults')) || 2)),
    children,
    childAges: ages.slice(0, children),
  };
}

/** Prices are shown in the property's local currency: NZ$ for NZ, A$ for AU. */
export const currencySymbol = (country?: string | null) => (country === 'AU' ? 'A$' : 'NZ$');
