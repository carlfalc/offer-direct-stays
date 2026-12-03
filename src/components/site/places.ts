/** Fallback coordinates for popular places, used when no Mapbox token is set
 *  (e.g. preview deployments) so search still works. Mapbox stays primary. */
export const PLACE_COORDS: Record<string, { name: string; lat: number; lng: number; country: 'NZ' | 'AU' }> = {
  auckland: { name: 'Auckland', lat: -36.8485, lng: 174.7633, country: 'NZ' },
  wellington: { name: 'Wellington', lat: -41.2865, lng: 174.7762, country: 'NZ' },
  christchurch: { name: 'Christchurch', lat: -43.5321, lng: 172.6362, country: 'NZ' },
  queenstown: { name: 'Queenstown', lat: -45.0312, lng: 168.6626, country: 'NZ' },
  rotorua: { name: 'Rotorua', lat: -38.1368, lng: 176.2497, country: 'NZ' },
  taupo: { name: 'Taupō', lat: -38.6857, lng: 176.0702, country: 'NZ' },
  'taupō': { name: 'Taupō', lat: -38.6857, lng: 176.0702, country: 'NZ' },
  whanganui: { name: 'Whanganui', lat: -39.9301, lng: 175.0479, country: 'NZ' },
  wanganui: { name: 'Whanganui', lat: -39.9301, lng: 175.0479, country: 'NZ' },
  napier: { name: 'Napier', lat: -39.4928, lng: 176.912, country: 'NZ' },
  nelson: { name: 'Nelson', lat: -41.2706, lng: 173.284, country: 'NZ' },
  wanaka: { name: 'Wānaka', lat: -44.7032, lng: 169.1321, country: 'NZ' },
  'wānaka': { name: 'Wānaka', lat: -44.7032, lng: 169.1321, country: 'NZ' },
  tauranga: { name: 'Tauranga', lat: -37.6878, lng: 176.1651, country: 'NZ' },
  dunedin: { name: 'Dunedin', lat: -45.8788, lng: 170.5028, country: 'NZ' },
  'new plymouth': { name: 'New Plymouth', lat: -39.0556, lng: 174.0752, country: 'NZ' },
  paihia: { name: 'Paihia', lat: -35.2806, lng: 174.0912, country: 'NZ' },
  sydney: { name: 'Sydney', lat: -33.8688, lng: 151.2093, country: 'AU' },
  melbourne: { name: 'Melbourne', lat: -37.8136, lng: 144.9631, country: 'AU' },
  brisbane: { name: 'Brisbane', lat: -27.4698, lng: 153.0251, country: 'AU' },
  'gold coast': { name: 'Gold Coast', lat: -28.0167, lng: 153.4, country: 'AU' },
  'byron bay': { name: 'Byron Bay', lat: -28.6474, lng: 153.602, country: 'AU' },
  noosa: { name: 'Noosa', lat: -26.3923, lng: 153.0904, country: 'AU' },
  perth: { name: 'Perth', lat: -31.9505, lng: 115.8605, country: 'AU' },
  adelaide: { name: 'Adelaide', lat: -34.9285, lng: 138.6007, country: 'AU' },
  hobart: { name: 'Hobart', lat: -42.8821, lng: 147.3272, country: 'AU' },
  cairns: { name: 'Cairns', lat: -16.9186, lng: 145.7781, country: 'AU' },
};

export function lookupPlace(q: string) {
  const key = q.split(',')[0].trim().toLowerCase();
  return PLACE_COORDS[key] ?? null;
}
