import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrip } from '@/contexts/TripContext';
import { supabase } from '@/integrations/supabase/client';
import { searchListings } from '@/lib/listings';
import { getSavedPropertyIds } from '@/lib/trips';
import { Property, ChatMessage, ShortlistItem, Room } from '@/types';
import type { SearchCriteria } from '@/components/explore/SearchForm';
import SearchBar from '@/components/site/SearchBar';
import { lookupPlace } from '@/components/site/places';
import { criteriaFromQuery, criteriaToQuery, defaultCriteria, currencySymbol } from '@/components/site/searchParams';
import PropertyResultCard from '@/components/explore/PropertyResultCard';
import MapPanel from '@/components/explore/MapPanel';
import ShortlistPanel from '@/components/explore/ShortlistPanel';
import PropertyDetailSheet from '@/components/explore/PropertyDetailSheet';
import OfferModal from '@/components/explore/OfferModal';
import type { ReviewPayload } from '@/components/review';
import { Button } from '@/components/ui/button';
import { MapPin, LogOut, Menu, Heart, Plane, Star, Map as MapIcon, List, Loader2, Search as SearchIcon, Home, Building2, Tent, LayoutGrid, SlidersHorizontal, Wallet, ChevronRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

const EARTH_KM = 6371;
function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return EARTH_KM * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

// Resolve any NZ/AU place name to coordinates via Mapbox geocoding.
async function geocodePlace(q: string, token: string) {
  if (!q) return null;
  // No Mapbox token (e.g. a preview build): use the built-in list of popular places.
  if (!token) return lookupPlace(q);
  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      q,
    )}.json?access_token=${token}&country=nz,au&types=place,locality,region&limit=5`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    const feats: any[] = j.features || [];
    if (!feats.length) return null;
    // Prefer the city/town itself over a suburb (e.g. "Whanganui", not "Whanganui East").
    const ql = q.trim().toLowerCase();
    const f =
      feats.find((x) => String(x.text || '').toLowerCase() === ql) ||
      feats.find((x) => (x.place_type || []).includes('place')) ||
      feats[0];
    const cc =
      (f.context || []).find((c: any) => String(c.id).startsWith('country'))?.short_code ||
      f.properties?.short_code ||
      '';
    return {
      name: f.text as string,
      lat: f.center[1] as number,
      lng: f.center[0] as number,
      country: (String(cc).toUpperCase() === 'AU' ? 'AU' : 'NZ') as 'NZ' | 'AU',
    };
  } catch {
    return null;
  }
}

const POOL_RE = /pool|swim/i;
function hasAmenity(p: Property, re: RegExp) {
  return (p.amenities || []).some((a) => re.test(a));
}

export default function Explore() {
  const { user, signOut, loading: authLoading } = useAuth();
  const { trip, setDestination, setCheckIn, setCheckOut, getPropertyPriceEstimate } = useTrip();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [shortlist, setShortlist] = useState<ShortlistItem[]>([]);
  const [watchlistedIds, setWatchlistedIds] = useState<string[]>([]);
  const [mapboxToken, setMapboxToken] = useState<string>(import.meta.env.VITE_MAPBOX_TOKEN || '');
  const [tone, setTone] = useState<'fun' | 'pro'>('fun');
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [visibleProperties, setVisibleProperties] = useState<Property[]>([]);
  const [mobileMapOpen, setMobileMapOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const refreshSaved = () => {
    if (user) getSavedPropertyIds(user.id).then(setSavedIds).catch(() => {});
  };

  // Results-page controls
  const [bandColor, setBandColor] = useState<'yellow' | 'orange' | 'navy'>(() => {
    try { return (localStorage.getItem('fs_band') as any) || 'navy'; } catch { return 'navy'; }
  });
  const pickBand = (c: 'yellow' | 'orange' | 'navy') => {
    setBandColor(c);
    try { localStorage.setItem('fs_band', c); } catch { /* ignore */ }
  };
  const [resultView, setResultView] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<'most_popular' | 'price_asc' | 'price_avg' | 'price_desc' | 'reviews' | 'most_accepted'>('most_popular');
  // Payment filter — extensible: add more options (upfront, pay-before) here + in the dropdown.
  const [payFilter, setPayFilter] = useState<'any' | 'none'>('any');
  const [perPage, setPerPage] = useState(20);
  const [page, setPage] = useState(1);
  const [maxBudget, setMaxBudget] = useState<number | null>(null); // null = no cap
  const [mobileCount, setMobileCount] = useState(20);

  const BUDGET_MAX: Record<string, number> = { all: 20000, homes: 20000, hotels: 1000, parks: 500 };
  const BUDGET_MIN: Record<string, number> = { all: 20, homes: 50, hotels: 50, parks: 20 };

  const chooseCat = (c: 'all' | 'homes' | 'hotels' | 'parks') => {
    setCatFilter(c);
    setMaxBudget(null);
    setPage(1);
    setMobileCount(20);
  };

  const priceOf = (p: Property): number | null => {
    const e = getPropertyPriceEstimate(p.id);
    return p.guide_min ?? p.guide_max ?? p.guide_price ?? e?.high ?? e?.low ?? null;
  };
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [results, setResults] = useState<Property[]>([]);
  const [searched, setSearched] = useState(false);
  const [catFilter, setCatFilter] = useState<'all' | 'homes' | 'hotels' | 'parks'>('all');
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria>({
    country: 'NZ', city: '', checkIn: '', checkOut: '', adults: 2, children: 0, childAges: [],
  });
  const [criteria, setCriteria] = useState<{
    destination?: string;
    adults?: number;
    children?: number;
    mustHaves?: string[];
    checkIn?: string;
    checkOut?: string;
    placeLabel?: string;
  }>({});

  // Property detail sheet
  const [detailProperty, setDetailProperty] = useState<Property | null>(null);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);

  // Offer modal
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerProperty, setOfferProperty] = useState<Property | null>(null);
  const [offerRoom, setOfferRoom] = useState<Room | null>(null);
  const [sentOfferIds, setSentOfferIds] = useState<string[]>([]);

  // Post-stay review modal (demo trigger)
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Infinite scroll (mobile): load another batch when the sentinel scrolls into view
  useEffect(() => {
    if (!isMobile || !searched) return;
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setMobileCount((c) => c + 20);
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [isMobile, searched, resultView, catFilter, results.length, mobileCount]);

  // Land straight on results: run the search in the URL (or a default) on
  // arrival. Search is public — travellers can browse before signing in.
  const didAutoSearch = useRef(false);
  useEffect(() => {
    if (authLoading || didAutoSearch.current) return;
    didAutoSearch.current = true;
    if (searched) return;
    const t = new URLSearchParams(location.search).get('type');
    if (t === 'homes' || t === 'hotels' || t === 'parks') setCatFilter(t);
    handleSearch(criteriaFromQuery(location.search) ?? { ...defaultCriteria(), city: 'Whanganui' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading]);

  // Load properties and watchlist on mount
  useEffect(() => {
    if (user) {
      loadProperties();
      loadWatchlist();
      getSavedPropertyIds(user.id).then(setSavedIds).catch(() => {});
    }
  }, [user]);

  const loadProperties = async () => {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading properties:', error);
      toast({
        title: 'Error',
        description: 'Failed to load properties',
        variant: 'destructive',
      });
    } else if (data) {
      setProperties(data as Property[]);
      setVisibleProperties(data as Property[]);
    }
  };

  const loadWatchlist = async () => {
    const { data, error } = await supabase
      .from('watchlists')
      .select('property_id')
      .eq('user_id', user?.id);

    if (!error && data) {
      setWatchlistedIds(data.map((w: any) => w.property_id));
    }
  };

  const logPropertyEvent = async (propertyId: string, eventType: string, metadata?: Record<string, any>) => {
    if (!user) return;
    const { error } = await supabase.from('property_events').insert({
      property_id: propertyId,
      user_id: user.id,
      event_type: eventType,
      metadata: metadata || null,
    });
    if (error) console.warn('Event log failed', error.message);
  };

  const handleSendMessage = async (content: string) => {
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    // Full conversation so far — used for robust JSON extraction (no chat loop)
    const convoText = [...messages, userMessage]
      .map((m) => `${m.role === 'user' ? 'Traveller' : 'Concierge'}: ${m.content}`)
      .join('\n');

    // 1) Extract structured criteria as JSON
    let extracted: any = {};
    try {
      const { data } = await supabase.functions.invoke('ai-router', {
        body: { type: 'extract', message: convoText },
      });
      if (data?.reply) extracted = JSON.parse(data.reply);
    } catch {
      /* fall back to what we already have */
    }

    const merged = {
      destination: extracted.destination || criteria.destination,
      adults: extracted.adults ?? criteria.adults,
      children: extracted.children ?? criteria.children,
      mustHaves:
        (extracted.must_haves && extracted.must_haves.length
          ? extracted.must_haves
          : criteria.mustHaves) || [],
      checkIn: extracted.check_in || criteria.checkIn,
      checkOut: extracted.check_out || criteria.checkOut,
      placeLabel: criteria.placeLabel,
    };

    // 2) Resolve a location (works for any NZ/AU place, e.g. Whanganui)
    let geo: { name: string; lat: number; lng: number; country: 'NZ' | 'AU' } | null = null;
    if (merged.destination) geo = await geocodePlace(merged.destination, mapboxToken);
    if (!geo && !merged.destination) geo = await geocodePlace(content, mapboxToken);

    let response = '';
    let recs: Property[] = [];

    if (geo) {
      merged.placeLabel = geo.name;
      setDestination({
        city: geo.name,
        country: geo.country,
        latitude: geo.lat,
        longitude: geo.lng,
        radius: 50,
      });

      // Real LiteAPI properties for the area (merged with claim status); demo table as fallback.
      let near: Property[] = [];
      try {
        near = await searchListings({ name: geo.name, lat: geo.lat, lng: geo.lng, country: geo.country });
      } catch {
        near = [];
      }
      if (near.length === 0) {
        const withDist = properties
          .filter((p) => p.latitude != null && p.longitude != null)
          .map((p) => ({
            p,
            d: haversineKm(geo!.lat, geo!.lng, p.latitude as number, p.longitude as number),
          }))
          .sort((a, b) => a.d - b.d);
        near = withDist.filter((x) => x.d <= 60).map((x) => x.p);
        if (near.length === 0) near = withDist.filter((x) => x.d <= 200).map((x) => x.p).slice(0, 6);
        if (near.length === 0) near = properties.filter((p) => p.country === geo!.country).slice(0, 6);
      }

      // Must-have handling (e.g. a swimming pool floats to the top)
      const wantsPool =
        (merged.mustHaves || []).some((m: string) => POOL_RE.test(m)) || POOL_RE.test(content);
      let poolCount = 0;
      if (wantsPool) {
        const pools = near.filter((p) => hasAmenity(p, POOL_RE));
        poolCount = pools.length;
        near = [...pools, ...near.filter((p) => !hasAmenity(p, POOL_RE))];
      }
      // Claimed/registered businesses get first priority in results (premium placement).
      near = [...near].sort((a, b) => Number(b.is_claimed) - Number(a.is_claimed));
      recs = near; // show every result in the scrollable sidebar
      setVisibleProperties(near.length ? near : properties);

      const kids = (merged.children || 0) > 0;
      const couple = merged.adults === 2 && !kids;
      const opener =
        tone === 'fun'
          ? kids
            ? "Ooh, a trip with the little ones — let's find somewhere they'll love too!"
            : couple
            ? 'A sneaky escape for two — lovely.'
            : "Nice one — let's get you sorted."
          : "Great — here's what I've found.";
      const poolBit = wantsPool
        ? poolCount > 0
          ? ` ${poolCount === 1 ? 'One spot has' : `${poolCount} spots have`} a pool, right up top — plus a few more worth a look.`
          : ' None nearby list a pool, but here are the closest options — tap a pin to check their facilities.'
        : '';
      const nAdults = merged.adults || 2;
      const guestsStr = `${nAdults} adult${nAdults > 1 ? 's' : ''}${kids ? ` + ${merged.children} child${(merged.children || 0) > 1 ? 'ren' : ''}` : ''}`;
      const fmtDate = (d?: string) => {
        if (!d) return '';
        const dt = new Date(d);
        return isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('en-NZ', { day: 'numeric', month: 'short' });
      };
      const ci = fmtDate(merged.checkIn);
      const co = fmtDate(merged.checkOut);
      const datesStr = ci ? (co ? ` · ${ci}–${co}` : ` · from ${ci}`) : '';
      response = `Got that — **${geo.name}** · ${guestsStr}${datesStr} · ${near.length} place${near.length === 1 ? '' : 's'} nearby.${poolBit}\n\nNot the right spot? Just type or say the correct details. Tap any pin or card to look closer, then **Make an Offer**.`;
    } else {
      response =
        tone === 'fun'
          ? "Hey! Just tell me **where** you fancy going, **when**, **how many** of you (adults & kids), and anything you really need — a pool, parking, pet-friendly. I'll pull up the map and show you what's around. 🌏"
          : "Happy to help. Tell me **where** you'd like to stay, **when**, **how many guests** (adults and children), and any must-haves — then I'll show you the options.";
    }

    setCriteria(merged);

    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: response,
      timestamp: new Date(),
      properties: recs.length ? recs : undefined,
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsLoading(false);
  };

  const handleSearch = async (c: SearchCriteria) => {
    setSearchCriteria(c);
    setIsLoading(true);
    setSearched(true);
    const countryName = c.country === 'AU' ? 'Australia' : 'New Zealand';
    let geo = await geocodePlace(`${c.city}, ${countryName}`, mapboxToken);
    if (!geo) geo = await geocodePlace(c.city, mapboxToken);
    let near: Property[] = [];
    if (geo) {
      setDestination({ city: geo.name, country: geo.country, latitude: geo.lat, longitude: geo.lng, radius: 50 });
      try {
        near = await searchListings({ name: geo.name, lat: geo.lat, lng: geo.lng, country: geo.country });
      } catch {
        near = [];
      }
      // registered/claimed businesses first
      near = [...near].sort((a, b) => Number(b.is_claimed) - Number(a.is_claimed));
    }
    setResults(near);
    setVisibleProperties(near);
    setIsLoading(false);
  };

  const handlePropertySelect = (property: Property) => {
    const isAlreadyShortlisted = shortlist.some(item => item.property.id === property.id);
    
    if (isAlreadyShortlisted) {
      setShortlist(prev => prev.filter(item => item.property.id !== property.id));
      toast({ description: `${property.name} removed from shortlist` });
      logPropertyEvent(property.id, 'shortlist_remove');
    } else {
      setShortlist(prev => [...prev, { property }]);
      toast({ description: `${property.name} added to shortlist` });
      logPropertyEvent(property.id, 'shortlist_add');
    }
    
    setSelectedPropertyId(property.id);
    logPropertyEvent(property.id, 'property_select');
  };

  const handlePropertyPinClick = (property: Property) => {
    setDetailProperty(property);
    setDetailSheetOpen(true);
    setSelectedPropertyId(property.id);
    logPropertyEvent(property.id, 'property_view', { source: 'map_pin' });
  };

  const handleAddToWatchlist = async (property: Property) => {
    if (!user) return;

    const isWatchlisted = watchlistedIds.includes(property.id);

    if (isWatchlisted) {
      // Remove from watchlist
      const { error } = await supabase
        .from('watchlists')
        .delete()
        .eq('user_id', user.id)
        .eq('property_id', property.id);

      if (error) {
        toast({ title: 'Error', description: 'Failed to remove from watchlist', variant: 'destructive' });
      } else {
        setWatchlistedIds(prev => prev.filter(id => id !== property.id));
        toast({ description: `${property.name} removed from watchlist` });
        logPropertyEvent(property.id, 'watchlist_remove');
      }
    } else {
      // Add to watchlist
      const { error } = await supabase
        .from('watchlists')
        .insert({ user_id: user.id, property_id: property.id });

      if (error) {
        toast({ title: 'Error', description: 'Failed to add to watchlist', variant: 'destructive' });
      } else {
        setWatchlistedIds(prev => [...prev, property.id]);
        toast({ description: `${property.name} added to watchlist` });
        logPropertyEvent(property.id, 'watchlist_add');
      }
    }
  };

  const handleRemoveFromShortlist = (propertyId: string) => {
    setShortlist(prev => prev.filter(item => item.property.id !== propertyId));
  };

  // Search from the strip: keep the URL in sync so results are shareable.
  const runSearch = (c: SearchCriteria) => {
    navigate(`/explore?${criteriaToQuery(c)}`, { replace: true });
    setPage(1);
    setMobileCount(20);
    handleSearch(c);
  };

  // Result card → full stay page (photos, rooms, house rules, offer box).
  const openStay = (property: Property) => {
    logPropertyEvent(property.id, 'property_view', { source: 'results' });
    navigate(`/stay/${encodeURIComponent(property.id)}?${criteriaToQuery(searchCriteria)}`);
  };

  const handleMakeOffer = (property: Property, room?: Room) => {
    // Browsing is public; making an offer needs an account. Come back here after.
    if (!user) {
      const next = `/stay/${encodeURIComponent(property.id)}?${criteriaToQuery(searchCriteria)}`;
      navigate(`/auth?mode=login&next=${encodeURIComponent(next)}`);
      return;
    }
    setOfferProperty(property);
    setOfferRoom(room || null);
    setOfferModalOpen(true);
    setDetailSheetOpen(false);
  };

  const handleOfferSent = (propertyId: string) => {
    setSentOfferIds((prev) => [...prev, propertyId]);
  };

  const handleReviewSubmit = (review: ReviewPayload) => {
    console.log('Review submitted (business brain payload):', review);
    toast({
      title: 'Thank you!',
      description: 'Your feedback helps us improve recommendations.',
    });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-[#667085]" />
      </div>
    );
  }

  const shortlistedIds = shortlist.map(item => item.property.id);

  // Derived results list (category + budget filter, then sort, then paginate)
  const BAND_BG: Record<string, string> = { yellow: '#FBEFC9', orange: '#F7D6B6', navy: '#1E2A4A' };
  const bandBg = BAND_BG[bandColor];
  const navy = bandColor === 'navy';
  const firstName = ((user?.user_metadata?.first_name as string | undefined)?.trim()) || user?.email?.split('@')[0] || 'there';
  const sym = currencySymbol(searchCriteria.country);

  // findastay ranking: LIVE businesses on our platform always rank first (a
  // reward for being onboard), then the guest's chosen sort within the live and
  // non-live groups. Every secondary key guards nulls so missing data can't crash.
  const isLive = (p: Property) => ((p.is_claimed === true || p.registration_status === 'registered') ? 0 : 1);
  const priceLow = (p: Property) => p.guide_min ?? priceOf(p);
  const priceHigh = (p: Property) => p.guide_max ?? priceOf(p);
  const priceAvg = (p: Property) => {
    const lo = p.guide_min ?? priceOf(p); const hi = p.guide_max ?? lo;
    return lo == null ? null : (hi == null ? lo : (lo + hi) / 2);
  };
  const nAsc = (a: number | null, b: number | null) => (a == null && b == null ? 0 : a == null ? 1 : b == null ? -1 : a - b);
  const nDesc = (a: number | null, b: number | null) => (a == null && b == null ? 0 : a == null ? 1 : b == null ? -1 : b - a);
  const byReviews = (a: Property, b: Property) => {
    const r = nDesc(a.rating ?? null, b.rating ?? null);
    return r !== 0 ? r : nDesc(a.review_count ?? null, b.review_count ?? null);
  };

  const filteredList = (() => {
    let list = results.filter((p) => catFilter === 'all' || (p.category || 'hotels') === catFilter);
    // "No prepayment" = the property takes no prepayment (pay direct), i.e. not
    // upfront and not pay-before-arrival.
    if (payFilter === 'none') list = list.filter((p) => p.payment_terms !== 'upfront' && p.payment_terms !== 'days_before');
    if (maxBudget != null) list = list.filter((p) => { const pr = priceOf(p); return pr == null || pr <= maxBudget; });
    list = [...list].sort((a, b) => {
      // Primary: live platform businesses first, always.
      const live = isLive(a) - isLive(b);
      if (live !== 0) return live;
      // Secondary: the guest's chosen sort.
      switch (sortBy) {
        case 'price_asc': return nAsc(priceLow(a), priceLow(b));
        case 'price_desc': return nDesc(priceHigh(a), priceHigh(b));
        case 'price_avg': return nAsc(priceAvg(a), priceAvg(b));
        case 'reviews': return byReviews(a, b);
        // No per-listing acceptance data yet (see backlog) — fall back to
        // reviews/popularity so the option works without crashing.
        case 'most_accepted': return byReviews(a, b);
        case 'most_popular':
        default: return byReviews(a, b);
      }
    });
    return list;
  })();
  const totalResults = filteredList.length;
  const pageCount = Math.max(1, Math.ceil(totalResults / perPage));
  const curPage = Math.min(page, pageCount);
  const shownResults = isMobile
    ? filteredList.slice(0, mobileCount)
    : filteredList.slice((curPage - 1) * perPage, curPage * perPage);

  const catButtons: { id: 'all' | 'homes' | 'hotels' | 'parks'; label: string; Icon?: any }[] = [
    { id: 'all', label: 'All' },
    { id: 'homes', label: 'Homes & apartments', Icon: Home },
    { id: 'hotels', label: 'Hotels & motels', Icon: Building2 },
    { id: 'parks', label: 'Holiday parks', Icon: Tent },
  ];

  const typeOptions: { id: 'all' | 'homes' | 'hotels' | 'parks'; label: string; Icon?: any }[] = [
    { id: 'all', label: 'All stays' },
    { id: 'homes', label: 'Homes & apartments', Icon: Home },
    { id: 'hotels', label: 'Hotels, motels & lodges', Icon: Building2 },
    { id: 'parks', label: 'Holiday parks', Icon: Tent },
  ];
  const countFor = (id: string) => id === 'all' ? results.length : results.filter((p) => (p.category || 'hotels') === id).length;
  const claimedCount = filteredList.filter((p) => isLive(p) === 0).length;

  const Filters = (
    <div className="space-y-4">
      {/* Map view toggle (map opens on demand) */}
      <button type="button" onClick={() => setMapOpen(true)}
        className="relative flex h-28 w-full items-end justify-center overflow-hidden rounded-xl border border-[#D0D5DD] bg-[#E8EEF5] pb-3"
        style={{ backgroundImage: 'linear-gradient(#d9e3ee 1px, transparent 1px), linear-gradient(90deg, #d9e3ee 1px, transparent 1px)', backgroundSize: '22px 22px' }}>
        <span className="flex items-center gap-2 rounded-md bg-[#1E2A4A] px-3.5 py-2 text-sm font-semibold text-white shadow"><MapIcon className="h-4 w-4" /> Map view</span>
      </button>

      <div className="overflow-hidden rounded-xl border border-[#D0D5DD] bg-white">
        <div className="border-b border-[#E4E7EC] px-4 py-3 text-sm font-bold text-[#101828]">Filter by</div>

        <fieldset className="border-b border-[#E4E7EC] px-4 py-3">
          <legend className="sr-only">Property type</legend>
          <div className="mb-2 text-sm font-semibold text-[#101828]">Property type</div>
          {typeOptions.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center justify-between gap-2 py-1.5 text-sm text-[#344054]">
              <span className="flex items-center gap-2">
                <input type="radio" name="fs-type" checked={catFilter === c.id} onChange={() => chooseCat(c.id)} className="h-4 w-4 accent-[#1E2A4A]" />
                {c.label}
              </span>
              <span className="text-xs text-[#667085]">{countFor(c.id)}</span>
            </label>
          ))}
        </fieldset>

        <div className="border-b border-[#E4E7EC] px-4 py-3">
          <div className="text-sm font-semibold text-[#101828]">Your budget (per night)</div>
          <input type="range" min={BUDGET_MIN[catFilter]} max={BUDGET_MAX[catFilter]} step={10}
            value={maxBudget ?? BUDGET_MAX[catFilter]}
            onChange={(e) => { const v = Number(e.target.value); setMaxBudget(v >= BUDGET_MAX[catFilter] ? null : v); setPage(1); setMobileCount(20); }}
            className="mt-3 w-full accent-[#1E2A4A]" aria-label="Maximum budget per night" />
          <div className="flex justify-between text-xs text-[#475467]">
            <span>{sym}{BUDGET_MIN[catFilter]}</span>
            <span>Up to {sym}{(maxBudget ?? BUDGET_MAX[catFilter]).toLocaleString()}{maxBudget == null ? '+' : ''}</span>
          </div>
        </div>

        <fieldset className="px-4 py-3">
          <legend className="sr-only">Payment</legend>
          <div className="mb-2 text-sm font-semibold text-[#101828]">Payment</div>
          {([['any', 'Any payment terms'], ['none', 'No prepayment']] as const).map(([v, label]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 py-1.5 text-sm text-[#344054]">
              <input type="radio" name="fs-pay" checked={payFilter === v} onChange={() => { setPayFilter(v); setPage(1); setMobileCount(20); }} className="h-4 w-4 accent-[#1E2A4A]" />
              {label}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="rounded-xl border border-[#E4E7EC] bg-[#F7F8FA] p-4 text-sm text-[#475467]">
        <div className="font-semibold text-[#1E2A4A]">How offers work</div>
        <p className="mt-1">Pick a stay and say what you’d like to pay. The property accepts, counters or passes — within 24 hours at most. No card holds.</p>
      </div>
    </div>
  );

  return (
    <div className="fas-site bg-white font-sans text-[#101828] antialiased">
      {/* Search strip */}
      <div className="bg-[#1E2A4A]">
        <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6">
          <SearchBar key={`${searchCriteria.city}|${searchCriteria.checkIn}|${searchCriteria.checkOut}`} variant="strip" initial={searchCriteria} loading={isLoading} onSearch={runSearch} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <nav className="flex flex-wrap items-center gap-1 text-sm text-[#475467]" aria-label="Breadcrumb">
          <button onClick={() => navigate('/')} className="hover:underline">Home</button><ChevronRight className="h-3.5 w-3.5" />
          <span>{searchCriteria.country === 'AU' ? 'Australia' : 'New Zealand'}</span><ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[#101828]">{searchCriteria.city || 'Search'}</span>
        </nav>

        <div className="mt-4 grid gap-6 lg:grid-cols-[280px_1fr]">
          {/* Sidebar filters (desktop) */}
          <aside className="hidden lg:block">{Filters}</aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
                  {isLoading ? `Searching ${searchCriteria.city || 'stays'}…` : `${searchCriteria.city || 'Stays'}: ${totalResults} stay${totalResults === 1 ? '' : 's'} found`}
                </h1>
                {claimedCount > 0 && <p className="mt-0.5 text-sm text-[#475467]">{claimedCount} on findastay and answering offers direct — shown first.</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2 whitespace-nowrap">
                {/* Mobile: filters + map */}
                <Sheet>
                  <SheetTrigger className="flex items-center gap-1.5 rounded-md border border-[#D0D5DD] px-3 py-2 text-sm font-semibold text-[#1E2A4A] lg:hidden">
                    <SlidersHorizontal className="h-4 w-4" /> Filters
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[300px] overflow-y-auto bg-white">{Filters}</SheetContent>
                </Sheet>
                <button type="button" onClick={() => setMapOpen(true)} className="flex items-center gap-1.5 rounded-md border border-[#D0D5DD] px-3 py-2 text-sm font-semibold text-[#1E2A4A] lg:hidden">
                  <MapIcon className="h-4 w-4" /> Map view
                </button>
                <label htmlFor="fs-sort" className="sr-only">Sort by</label>
                <select id="fs-sort" value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value as any); setPage(1); setMobileCount(20); }}
                  className="rounded-md border border-[#D0D5DD] bg-white px-3 py-2 text-sm font-semibold text-[#1E2A4A] outline-none">
                  <option value="most_popular">Sort: Our top picks</option>
                  <option value="price_asc">Sort: Lowest guide price</option>
                  <option value="price_desc">Sort: Highest guide price</option>
                  <option value="reviews">Sort: Best reviewed</option>
                </select>
                <div className="hidden overflow-hidden rounded-md border border-[#D0D5DD] sm:inline-flex">
                  <button type="button" aria-label="List view" onClick={() => setResultView('list')} className={cn('px-2.5 py-2', resultView === 'list' ? 'bg-[#1E2A4A] text-white' : 'bg-white text-[#1E2A4A]')}><List className="h-4 w-4" /></button>
                  <button type="button" aria-label="Grid view" onClick={() => setResultView('grid')} className={cn('px-2.5 py-2', resultView === 'grid' ? 'bg-[#1E2A4A] text-white' : 'bg-white text-[#1E2A4A]')}><LayoutGrid className="h-4 w-4" /></button>
                </div>
              </div>
            </div>

            <div className="mt-4">
            {isLoading ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="grid animate-pulse gap-4 rounded-xl border border-[#E4E7EC] p-4 sm:grid-cols-[240px_1fr]">
                    <div className="aspect-[16/10] rounded-lg bg-[#F2F4F7]" />
                    <div className="space-y-3"><div className="h-5 w-1/2 rounded bg-[#F2F4F7]" /><div className="h-4 w-1/3 rounded bg-[#F2F4F7]" /><div className="h-4 w-2/3 rounded bg-[#F2F4F7]" /></div>
                  </div>
                ))}
              </div>
            ) : totalResults === 0 ? (
              <div className="rounded-xl border border-[#E4E7EC] py-16 text-center text-sm text-[#475467]">
                <SearchIcon className="mx-auto mb-3 h-8 w-8 opacity-40" />
                No stays found for {searchCriteria.city || 'that search'}. Try another town, property type or a higher budget.
              </div>
            ) : (
              <>
                <div className={resultView === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-4'}>
                  {shownResults.map((property) => (
                    <PropertyResultCard
                      key={property.id}
                      property={property}
                      view={resultView}
                      onViewDetails={() => openStay(property)}
                      onMakeOffer={() => handleMakeOffer(property)}
                      saved={savedIds.has(property.id)}
                      onSavedChange={refreshSaved}
                      hideSave={!user}
                    />
                  ))}
                </div>

                {!isMobile && pageCount > 1 && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1">
                      <button className="h-9 min-w-9 rounded-md border border-[#D0D5DD] bg-white px-2 font-semibold disabled:opacity-40" disabled={curPage <= 1} onClick={() => setPage(curPage - 1)}>‹</button>
                      {Array.from({ length: Math.min(pageCount, 6) }, (_, i) => i + 1).map((n) => (
                        <button key={n} onClick={() => setPage(n)} className={cn('h-9 min-w-9 rounded-md border px-2 font-semibold', n === curPage ? 'border-[#1E2A4A] bg-[#1E2A4A] text-white' : 'border-[#D0D5DD] bg-white text-[#1E2A4A]')}>{n}</button>
                      ))}
                      <button className="h-9 min-w-9 rounded-md border border-[#D0D5DD] bg-white px-2 font-semibold disabled:opacity-40" disabled={curPage >= pageCount} onClick={() => setPage(curPage + 1)}>›</button>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-[#475467]">
                      Per page
                      <div className="inline-flex overflow-hidden rounded-md border border-[#D0D5DD]">
                        {[20, 50, 100].map((n) => (
                          <button key={n} onClick={() => { setPerPage(n); setPage(1); }} className={cn('px-2.5 py-1.5 text-sm font-semibold', perPage === n ? 'bg-[#1E2A4A] text-white' : 'bg-white text-[#1E2A4A]')}>{n}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {isMobile && mobileCount < totalResults && (
                  <div ref={sentinelRef} className="mt-5 py-3 text-center text-sm text-[#475467]">Loading more stays…</div>
                )}
              </>
            )}
            </div>

            {shortlist.length > 0 && (
              <div className="mt-6">
                <ShortlistPanel items={shortlist} onRemove={handleRemoveFromShortlist} onMakeOffer={(p) => handleMakeOffer(p)} sentOfferIds={sentOfferIds} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MAP OVERLAY — on-demand, opened from "Map view" */}
      {mapOpen && (
        <div className="fixed inset-0 bg-white" style={{ zIndex: 50 }}>
          <Button onClick={() => setMapOpen(false)} size="sm" className="absolute left-4 top-4 z-10 gap-2 bg-[#1E2A4A] text-white shadow-lg hover:bg-[#2A3A63]">
            <List className="h-4 w-4" /> Back to list
          </Button>
          <MapPanel
            properties={filteredList.length ? filteredList : visibleProperties}
            selectedPropertyId={selectedPropertyId}
            shortlistedIds={shortlistedIds}
            watchlistedIds={watchlistedIds}
            onPropertySelect={handlePropertySelect}
            onPropertyClick={handlePropertyPinClick}
            mapboxToken={mapboxToken}
            onTokenChange={setMapboxToken}
          />
        </div>
      )}

      {/* Property Detail Sheet (for map pin clicks) */}
      <PropertyDetailSheet
        property={detailProperty}
        open={detailSheetOpen}
        onOpenChange={setDetailSheetOpen}
        onMakeOffer={handleMakeOffer}
        onAddToWatchlist={handleAddToWatchlist}
        isWatchlisted={detailProperty ? watchlistedIds.includes(detailProperty.id) : false}
      />

      {/* Offer Modal */}
      <OfferModal
        open={offerModalOpen}
        onOpenChange={setOfferModalOpen}
        property={offerProperty}
        initialAdults={searchCriteria.adults}
        initialChildren={searchCriteria.children}
        initialCheckIn={searchCriteria.checkIn}
        initialCheckOut={searchCriteria.checkOut}
        onOfferSent={handleOfferSent}
      />
    </div>
  );
}
