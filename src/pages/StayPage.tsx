import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import PublicLayout from '@/components/site/PublicLayout';
import OfferModal from '@/components/explore/OfferModal';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { criteriaFromQuery, criteriaToQuery, currencySymbol, defaultCriteria } from '@/components/site/searchParams';
import { mapHotelToProperty, loadListingRooms, loadLiteApiRooms } from '@/lib/listings';
import { FEE_BANDS_LABEL } from '@/lib/fees';
import { cleanPropertyText } from '@/lib/contentFilter';
import type { Property, Room } from '@/types';
import {
  MapPin, Star, Check, BadgeCheck, Clock, Users, BedDouble, Images, Loader2, ThumbsUp, ThumbsDown,
  CalendarDays, Megaphone, ChevronRight, Info,
} from 'lucide-react';

// HTML → text, minus outdated vaccine/COVID notices (generic filter in lib/contentFilter).
const strip = (s?: string) => cleanPropertyText(s);

function scoreWord(r: number) {
  if (r >= 9) return 'Exceptional';
  if (r >= 8.5) return 'Excellent';
  if (r >= 8) return 'Very good';
  if (r >= 7) return 'Good';
  return 'Pleasant';
}

const fmtDate = (d: string) => {
  const dt = new Date(d + 'T00:00:00');
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function StayPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const criteria = useMemo(() => criteriaFromQuery(location.search) ?? defaultCriteria(), [location.search]);

  const [hotel, setHotel] = useState<any | null>(null);
  const [property, setProperty] = useState<Property | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [nudged, setNudged] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      setLoading(true);
      setFailed(false);
      try {
        const { data } = await supabase.functions.invoke('liteapi-content-ts', { body: { action: 'hotelDetails', hotelId: id } });
        const d = (data as any)?.data ?? data;
        if (!d || !d.name) throw new Error('not found');
        const country: 'NZ' | 'AU' = String(d.country || '').toUpperCase() === 'AU' ? 'AU' : 'NZ';
        const p = mapHotelToProperty(d, country);
        // Claimed + published on findastay?
        const { data: l } = await supabase
          .from('fs_listings' as any)
          .select('id,status,published_at,property_type,payment_terms,payment_lead_days')
          .eq('liteapi_hotel_id', id)
          .maybeSingle();
        const live = !!l && (l as any).status === 'active' && (l as any).published_at != null;
        if (live) {
          p.is_claimed = true;
          p.registration_status = 'registered';
          p.payment_terms = (l as any).payment_terms ?? null;
          p.payment_lead_days = (l as any).payment_lead_days ?? null;
          if ((l as any).property_type) p.property_type = (l as any).property_type;
        }
        const rs = live ? await loadListingRooms(id) : await loadLiteApiRooms(id);
        const guides = rs.map((r) => r.avg_rate).filter((v): v is number => typeof v === 'number');
        if (guides.length) { p.guide_min = Math.min(...guides); p.guide_max = Math.max(...guides); }
        if (off) return;
        setHotel(d);
        setProperty(p);
        setRooms(rs);
        document.title = `${d.name}, ${d.city} — findastay`;
      } catch {
        if (!off) setFailed(true);
      } finally {
        if (!off) setLoading(false);
      }
    })();
    return () => { off = true; };
  }, [id]);

  const makeOffer = () => {
    if (!user) {
      const next = `${location.pathname}${location.search}`;
      navigate(`/auth?mode=login&next=${encodeURIComponent(next)}`);
      return;
    }
    setOfferOpen(true);
  };

  const nudge = async () => {
    if (!property) return;
    try {
      await (supabase as any).from('fs_listing_leads').insert({
        liteapi_hotel_id: property.id, property_name: property.name, city: property.city,
        type: 'traveller_nudge', requested_by: user?.id ?? null, note: 'Requested by traveller',
      } as any);
      setNudged(true);
      toast({ title: 'Thanks — we’ll invite them', description: `We’ll ask ${property.name} to join findastay.` });
    } catch {
      toast({ title: 'Could not send', description: 'Please try again.', variant: 'destructive' });
    }
  };

  if (loading) {
    return <PublicLayout><div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#667085]" /></div></PublicLayout>;
  }
  if (failed || !hotel || !property) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-[#101828]">We couldn’t load this stay</h1>
          <p className="mt-2 text-[#475467]">It may have been removed, or the connection dropped.</p>
          <Link to="/explore" className="mt-6 inline-block rounded-md bg-[#1E2A4A] px-5 py-3 font-semibold text-white">Back to search</Link>
        </div>
      </PublicLayout>
    );
  }

  const sym = currencySymbol(property.country);
  const photos: string[] = (hotel.hotelImages || []).map((i: any) => i.urlHd || i.url).filter(Boolean);
  if (!photos.length && property.image_url) photos.push(property.image_url);
  const claimed = !!property.is_claimed;
  const stars = Number(hotel.starRating) || 0;
  const desc = strip(hotel.hotelDescription);
  const facilities: string[] = (hotel.hotelFacilities || []).slice(0, 18);
  const pros: string[] = hotel.sentiment_analysis?.pros || [];
  const cons: string[] = hotel.sentiment_analysis?.cons || [];
  const times = hotel.checkinCheckoutTimes || {};
  const countryName = property.country === 'AU' ? 'Australia' : 'New Zealand';
  const backToResults = `/explore?${criteriaToQuery({ ...criteria, city: criteria.city || property.city, country: property.country })}`;
  const nights = Math.max(1, Math.round((new Date(criteria.checkOut).getTime() - new Date(criteria.checkIn).getTime()) / 864e5));
  const mapsUrl = property.latitude != null ? `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}` : null;
  const payLine = property.payment_terms === 'upfront' ? 'Pay the property on confirmation'
    : property.payment_terms === 'days_before' && property.payment_lead_days ? `Pay the property ${property.payment_lead_days} days before arrival`
    : 'No prepayment — pay the property direct';

  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1 text-sm text-[#475467]" aria-label="Breadcrumb">
          <Link to="/" className="hover:underline">Home</Link><ChevronRight className="h-3.5 w-3.5" />
          <span>{countryName}</span><ChevronRight className="h-3.5 w-3.5" />
          <Link to={backToResults} className="hover:underline">{property.city}</Link><ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate text-[#101828]">{property.name}</span>
        </nav>

        {/* Title */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {hotel.hotelType && <span className="rounded bg-[#F2F4F7] px-2 py-0.5 text-xs font-semibold text-[#344054]">{hotel.hotelType}</span>}
              {stars > 0 && (
                <span className="flex items-center gap-0.5" aria-label={`${stars} star property`}>
                  {Array.from({ length: Math.min(5, stars) }, (_, i) => <Star key={i} className="h-3.5 w-3.5 fill-[#F5A524] text-[#F5A524]" />)}
                </span>
              )}
              {claimed
                ? <span className="inline-flex items-center gap-1 rounded bg-[#ECFDF3] px-2 py-0.5 text-xs font-semibold text-[#067647]"><BadgeCheck className="h-3.5 w-3.5" /> Open to offers</span>
                : <span className="inline-flex items-center gap-1 rounded bg-[#F2F4F7] px-2 py-0.5 text-xs font-semibold text-[#475467]"><Clock className="h-3.5 w-3.5" /> Not taking offers yet</span>}
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#101828]">{property.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#475467]">
              <MapPin className="h-4 w-4" /> {[hotel.address, property.city, hotel.zip].filter(Boolean).join(', ')}
              {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#1E2A4A] underline">Show on map</a>}
            </div>
          </div>
          {property.rating ? (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="font-semibold text-[#101828]">{scoreWord(property.rating)}</div>
                {property.review_count ? <div className="text-xs text-[#475467]">{property.review_count.toLocaleString()} reviews</div> : null}
              </div>
              <div className="grid h-11 w-11 place-items-center rounded-lg rounded-bl-none bg-[#1E2A4A] text-lg font-bold text-white">{property.rating.toFixed(1)}</div>
            </div>
          ) : null}
        </div>

        {/* Photos */}
        {photos.length > 0 && (
          <div className="relative mt-5 grid h-[260px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl sm:h-[420px]">
            {photos.slice(0, 5).map((src, i) => (
              <button key={src + i} onClick={() => setGallery(true)}
                className={i === 0 ? 'col-span-4 row-span-2 sm:col-span-2' : 'hidden sm:block'}>
                <img src={src} alt={i === 0 ? property.name : ''} className="h-full w-full object-cover" loading={i === 0 ? 'eager' : 'lazy'} />
              </button>
            ))}
            {photos.length > 1 && (
              <button onClick={() => setGallery(true)} className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-md bg-white px-3 py-2 text-sm font-semibold text-[#1E2A4A] shadow">
                <Images className="h-4 w-4" /> All {photos.length} photos
              </button>
            )}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Main column */}
          <div className="min-w-0 space-y-10">
            {!claimed && (
              <div className="flex flex-col gap-3 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-[#93370D]">
                  <div className="font-semibold">This property hasn’t joined findastay yet</div>
                  You can still send an offer — we’ll invite the owner to respond. Or nudge them to claim their free listing.
                </div>
                <div className="flex flex-none gap-2">
                  <button onClick={nudge} disabled={nudged} className="inline-flex items-center gap-1.5 rounded-md border border-[#B54708] px-3 py-2 text-sm font-semibold text-[#B54708] disabled:opacity-60">
                    {nudged ? <><Check className="h-4 w-4" /> Nudged</> : <><Megaphone className="h-4 w-4" /> Nudge them</>}
                  </button>
                  <Link to="/business/register" className="rounded-md bg-[#1E2A4A] px-3 py-2 text-sm font-semibold text-white">Is this yours? Claim it</Link>
                </div>
              </div>
            )}

            {desc && (
              <section>
                <h2 className="text-xl font-bold text-[#101828]">About this property</h2>
                <div className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#344054]">{desc}</div>
              </section>
            )}

            {facilities.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-[#101828]">Popular facilities</h2>
                <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
                  {facilities.map((f) => <li key={f} className="flex items-center gap-2 text-sm text-[#344054]"><Check className="h-4 w-4 flex-none text-[#067647]" /> {f}</li>)}
                </ul>
              </section>
            )}

            {(pros.length > 0 || cons.length > 0) && (
              <section>
                <h2 className="text-xl font-bold text-[#101828]">What guests say</h2>
                <p className="mt-1 text-sm text-[#667085]">A summary of published guest reviews{property.review_count ? ` (${property.review_count.toLocaleString()})` : ''}.</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <ul className="space-y-1.5 rounded-xl border border-[#E4E7EC] p-4">
                    {pros.slice(0, 6).map((t) => <li key={t} className="flex items-center gap-2 text-sm text-[#344054]"><ThumbsUp className="h-4 w-4 text-[#067647]" /> {t}</li>)}
                  </ul>
                  {cons.length > 0 && (
                    <ul className="space-y-1.5 rounded-xl border border-[#E4E7EC] p-4">
                      {cons.slice(0, 6).map((t) => <li key={t} className="flex items-center gap-2 text-sm text-[#344054]"><ThumbsDown className="h-4 w-4 text-[#667085]" /> {t}</li>)}
                    </ul>
                  )}
                </div>
              </section>
            )}

            <section id="rooms">
              <h2 className="text-xl font-bold text-[#101828]">Rooms</h2>
              {rooms.length === 0 ? (
                <p className="mt-3 text-sm text-[#475467]">Room details aren’t available yet — you can still make an offer for the property.</p>
              ) : (
                <div className="mt-3 overflow-hidden rounded-xl border border-[#E4E7EC]">
                  {rooms.map((r, i) => (
                    <div key={r.id} className={'grid gap-4 p-4 sm:grid-cols-[140px_1fr_auto] ' + (i ? 'border-t border-[#E4E7EC]' : '')}>
                      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[#F2F4F7]">
                        {r.image_url && <img src={r.image_url} alt={r.name} loading="lazy" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#1E2A4A]">{r.name}</div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#475467]">
                          <span className="flex items-center gap-1"><Users className="h-4 w-4" /> Sleeps {r.max_occupancy ?? r.max_adults + (r.max_children || 0)}</span>
                          {r.bed_configuration && <span className="flex items-center gap-1"><BedDouble className="h-4 w-4" /> {r.bed_configuration}</span>}
                        </div>
                        {r.amenities && r.amenities.length > 0 && <div className="mt-2 text-xs text-[#667085]">{r.amenities.slice(0, 5).join(' · ')}</div>}
                      </div>
                      <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                        {typeof r.avg_rate === 'number'
                          ? <div className="text-right"><div className="text-xs text-[#667085]">Guide price</div><div className="text-lg font-bold text-[#101828]">{sym}{Math.round(r.avg_rate)}<span className="text-xs font-normal text-[#667085]"> /night</span></div></div>
                          : <div className="text-sm font-semibold text-[#101828]">Make an offer</div>}
                        <button onClick={makeOffer} className="rounded-md bg-[#1E2A4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2A3A63]">Make an offer</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-xl font-bold text-[#101828]">House rules</h2>
              <dl className="mt-3 divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] text-sm">
                {times.checkin_start && <div className="grid grid-cols-[140px_1fr] p-4"><dt className="font-semibold text-[#344054]">Check-in</dt><dd className="text-[#475467]">From {times.checkin_start}{times.checkin_end ? ` to ${times.checkin_end}` : ''}</dd></div>}
                {times.checkout && <div className="grid grid-cols-[140px_1fr] p-4"><dt className="font-semibold text-[#344054]">Check-out</dt><dd className="text-[#475467]">By {times.checkout}</dd></div>}
                <div className="grid grid-cols-[140px_1fr] p-4"><dt className="font-semibold text-[#344054]">Children</dt><dd className="text-[#475467]">{hotel.childAllowed === false ? 'Not allowed' : 'Children welcome'}</dd></div>
                <div className="grid grid-cols-[140px_1fr] p-4"><dt className="font-semibold text-[#344054]">Pets</dt><dd className="text-[#475467]">{hotel.petsAllowed ? 'Pets allowed' : 'No pets'}</dd></div>
                {claimed && <div className="grid grid-cols-[140px_1fr] p-4"><dt className="font-semibold text-[#344054]">Payment</dt><dd className="text-[#475467]">{payLine}</dd></div>}
              </dl>
              {strip(hotel.hotelImportantInformation) && (
                <p className="mt-3 flex gap-2 text-xs leading-relaxed text-[#667085]"><Info className="h-4 w-4 flex-none" /> {strip(hotel.hotelImportantInformation)}</p>
              )}
            </section>
          </div>

          {/* Offer box */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-[#D0D5DD] p-5 shadow-sm">
              <div className="text-sm text-[#475467]">{property.guide_min != null ? 'Guide price from' : 'No guide price listed'}</div>
              {property.guide_min != null
                ? <div className="text-2xl font-bold text-[#101828]">{sym}{Math.round(property.guide_min)} <span className="text-sm font-normal text-[#667085]">/night</span></div>
                : <div className="text-2xl font-bold text-[#101828]">Make an offer</div>}
              <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-lg border border-[#D0D5DD] text-sm">
                <div className="border-r border-[#D0D5DD] p-3"><div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Check-in</div><div className="font-semibold text-[#101828]">{fmtDate(criteria.checkIn)}</div></div>
                <div className="p-3"><div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Check-out</div><div className="font-semibold text-[#101828]">{fmtDate(criteria.checkOut)}</div></div>
                <div className="col-span-2 border-t border-[#D0D5DD] p-3"><div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">Guests</div><div className="font-semibold text-[#101828]">{criteria.adults} adult{criteria.adults === 1 ? '' : 's'}{criteria.children ? ` · ${criteria.children} child${criteria.children === 1 ? '' : 'ren'}` : ''} · {nights} night{nights === 1 ? '' : 's'}</div></div>
              </div>
              <Link to={backToResults} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E2A4A] underline"><CalendarDays className="h-3.5 w-3.5" /> Change dates or guests</Link>
              <button onClick={makeOffer} className="mt-4 w-full rounded-md bg-[#1E2A4A] py-3 text-base font-semibold text-white hover:bg-[#2A3A63]">Make an offer</button>
              <ul className="mt-4 space-y-2 text-sm text-[#344054]">
                <li className="flex gap-2"><Check className="h-4 w-4 flex-none text-[#067647]" /> Free to make an offer — no card holds</li>
                <li className="flex gap-2"><Check className="h-4 w-4 flex-none text-[#067647]" /> Answer within 24 hours at most</li>
                {claimed && <li className="flex gap-2"><Check className="h-4 w-4 flex-none text-[#067647]" /> {payLine}</li>}
              </ul>
              <div className="mt-4 rounded-lg bg-[#F7F8FA] p-3 text-xs leading-relaxed text-[#475467]">
                If the property accepts, you have 1 hour to confirm and pay a fixed commitment fee ({FEE_BANDS_LABEL}, by stay total). It’s charged only if they accept, and it’s non-refundable.
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Dialog open={gallery} onOpenChange={setGallery}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto bg-white">
          <DialogTitle className="text-[#101828]">{property.name} — photos</DialogTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {photos.map((src, i) => <img key={src + i} src={src} alt="" loading="lazy" className="w-full rounded-md object-cover" />)}
          </div>
        </DialogContent>
      </Dialog>

      <OfferModal
        open={offerOpen}
        onOpenChange={setOfferOpen}
        property={property}
        initialAdults={criteria.adults}
        initialChildren={criteria.children}
        initialCheckIn={criteria.checkIn}
        initialCheckOut={criteria.checkOut}
      />
    </PublicLayout>
  );
}
