import { Property } from '@/types';
import { MapPin, BadgeCheck, CalendarClock, Check, Clock } from 'lucide-react';
import { PropertyPriceEstimate } from '@/contexts/TripContext';
import { cn } from '@/lib/utils';
import SaveToTripButton from './SaveToTripButton';
import { currencySymbol } from '@/components/site/searchParams';

interface PropertyResultCardProps {
  property: Property;
  onMakeOffer: () => void;
  onViewDetails: () => void;
  onAddToWatchlist?: () => void;
  isWatchlisted?: boolean;
  saved?: boolean;
  onSavedChange?: () => void;
  priceEstimate?: PropertyPriceEstimate;
  view?: 'list' | 'grid';
  /** Hide the save-to-trip heart (e.g. for guests who aren't signed in). */
  hideSave?: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  hotel: 'Hotel', motel: 'Motel', hostel: 'Hostel', lodge: 'Lodge', apartment: 'Apartment',
  home: 'Home', home_apartment: 'Home', house: 'House', cabin: 'Cabin', cottage: 'Cottage',
  bach: 'Bach', resort: 'Resort', bnb: 'B&B', holiday_park: 'Holiday park',
};

function scoreWord(r: number): string {
  if (r >= 9) return 'Exceptional';
  if (r >= 8.5) return 'Excellent';
  if (r >= 8) return 'Very good';
  if (r >= 7) return 'Good';
  return 'Pleasant';
}

/** Marketplace-style result row: photo · details · score, price and action. */
export default function PropertyResultCard({
  property, onMakeOffer, onViewDetails, saved, onSavedChange, view = 'list', hideSave,
}: PropertyResultCardProps) {
  const sym = currencySymbol(property.country);
  const grid = view === 'grid';
  const registered = property.registration_status === 'registered' || !!property.is_claimed;
  const typeLabel = registered && property.property_type ? TYPE_LABELS[property.property_type.toLowerCase()] : undefined;
  const rating = property.rating ?? null;
  const highlights = (property.amenities || []).filter((a) => !/non-smoking|smoke/i.test(a)).slice(0, 3);

  const payLine = (() => {
    const t = property.payment_terms;
    if (t === 'upfront') return 'Pay on confirmation';
    if (t === 'days_before' && property.payment_lead_days) return `Pay ${property.payment_lead_days} days before arrival`;
    return 'No prepayment — pay the property direct';
  })();

  return (
    <article
      onClick={onViewDetails}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-xl border bg-white transition hover:shadow-[0_8px_24px_-12px_rgba(16,24,40,.28)]',
        registered ? 'border-[#D0D5DD]' : 'border-[#E4E7EC]',
        grid ? 'flex flex-col' : 'grid grid-cols-1 sm:grid-cols-[240px_1fr]',
      )}
    >
      {/* Photo */}
      <div className={cn('relative overflow-hidden bg-[#F2F4F7]', grid ? 'aspect-[16/10]' : 'aspect-[16/10] sm:aspect-auto sm:min-h-[200px]')}>
        {property.image_url && (
          <img src={property.image_url} alt={property.name} loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        )}
        {registered && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded bg-[#1E2A4A] px-2 py-1 text-[11px] font-semibold text-white">
            <BadgeCheck className="h-3.5 w-3.5" /> On findastay
          </span>
        )}
        {!hideSave && <SaveToTripButton property={property} saved={saved} onChange={onSavedChange} className="absolute right-2.5 top-2.5 z-10" />}
      </div>

      {/* Body */}
      <div className={cn('grid gap-4 p-4', grid ? '' : 'sm:grid-cols-[1fr_auto]')}>
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-snug text-[#1E2A4A] group-hover:underline">{property.name}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-[#475467]">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{property.area ? `${property.area}, ` : ''}{property.city}</span>
            {typeLabel && <><span aria-hidden>·</span><span>{typeLabel}</span></>}
          </div>

          {registered ? (
            <div className="mt-3 inline-flex items-center gap-1 rounded bg-[#ECFDF3] px-2 py-0.5 text-xs font-semibold text-[#067647]">
              <Check className="h-3.5 w-3.5" /> Open to offers · answers direct
            </div>
          ) : (
            <div className="mt-3 inline-flex items-center gap-1 rounded bg-[#F2F4F7] px-2 py-0.5 text-xs font-semibold text-[#475467]">
              <Clock className="h-3.5 w-3.5" /> Not on findastay yet — we’ll invite them
            </div>
          )}

          {highlights.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#475467]">
              {highlights.map((h) => <li key={h} className="flex items-center gap-1"><Check className="h-3 w-3 text-[#067647]" /> {h}</li>)}
            </ul>
          )}

          {registered && (
            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#067647]">
              {property.payment_terms === 'days_before' ? <CalendarClock className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
              {payLine}
            </div>
          )}
        </div>

        <div className={cn('flex flex-col justify-between gap-3', grid ? 'items-start' : 'items-start sm:min-w-[170px] sm:items-end sm:text-right')}>
          {rating ? (
            <div className="flex items-center gap-2">
              <div className="leading-tight">
                <div className="text-sm font-semibold text-[#101828]">{scoreWord(rating)}</div>
                {property.review_count ? <div className="text-xs text-[#667085]">{property.review_count.toLocaleString()} reviews</div> : null}
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-md rounded-bl-none bg-[#1E2A4A] text-sm font-bold text-white">{rating.toFixed(1)}</span>
            </div>
          ) : <span />}

          <div className={cn('flex flex-col gap-2', grid ? 'items-start' : 'items-start sm:items-end')}>
            <div className="leading-tight">
              {property.guide_min != null ? (
                <>
                  <div className="text-xs text-[#667085]">Guide price from</div>
                  <div className="text-xl font-bold text-[#101828]">{sym}{Math.round(property.guide_min)}<span className="text-xs font-normal text-[#667085]"> /night</span></div>
                </>
              ) : (
                <div className="text-sm text-[#667085]">No guide price listed —<br className="hidden sm:block" /> name yours</div>
              )}
            </div>
            <button
              className="rounded-md bg-[#1E2A4A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2A3A63]"
              onClick={(e) => { e.stopPropagation(); onMakeOffer(); }}
            >
              Make an offer
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
