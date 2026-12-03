/**
 * Generic filter for outdated pandemic-era notices in third-party (LiteAPI)
 * property text — vaccination requirements, COVID-19 measures, test/quarantine
 * rules and similar. These are no longer accurate for NZ/AU travel and read as
 * live entry requirements, so we hide them rather than show them to travellers.
 *
 * It is pattern-based (not per-hotel): any HTML block (<p>, <li>, heading) or
 * plain-text sentence that mentions one of the terms below is dropped; the rest
 * of the description is kept as-is.
 */
const OUTDATED_HEALTH = new RegExp(
  [
    'covid(?:[-\\s]?19)?',
    'coronavirus',
    'sars-?cov-?2',
    'pandemic',
    'vaccin\\w*',
    'vax(?:xed)?\\b',
    'immuni[sz]ation record',
    'negative (?:pcr|rat|antigen|covid|test|result)',
    '(?:pcr|antigen|rapid antigen) test\\w*',
    'quarantin\\w*',
    'self-?isolat\\w*',
    'social(?:ly)? distanc\\w*',
    'physical distanc\\w*',
    'face ?(?:masks?|coverings?)',
    'masks? (?:are|is|must be) (?:required|mandatory|worn)',
    'contact tracing',
    'temperature (?:check|screening)s?',
    'health declaration',
  ].join('|'),
  'i',
);

export function hasOutdatedHealthNotice(s?: string | null): boolean {
  return !!s && OUTDATED_HEALTH.test(s);
}

/** Drop HTML blocks that mention an outdated health notice (keeps everything else). */
function dropHtmlBlocks(html: string): string {
  return html.replace(/<(p|li|h[1-6]|div)\b[^>]*>([\s\S]*?)<\/\1>/gi, (block, _tag, inner) =>
    hasOutdatedHealthNotice(inner.replace(/<[^>]+>/g, ' ')) ? '' : block,
  );
}

/** Drop plain-text sentences that mention an outdated health notice. */
function dropSentences(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      // Split on sentence ends, including LiteAPI's missing-space joins ("property.Guests").
      const parts = line.split(/(?<=[.!?])(?:\s+|(?=[A-Z]))/);
      return parts.filter((p) => !hasOutdatedHealthNotice(p)).join(' ').trim();
    })
    .join('\n');
}

/** HTML → plain text with paragraph breaks, minus outdated health notices. */
export function cleanPropertyText(raw?: string | null): string {
  if (!raw) return '';
  const html = dropHtmlBlocks(String(raw));
  const text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h[1-6]|div)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
  return dropSentences(text).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
