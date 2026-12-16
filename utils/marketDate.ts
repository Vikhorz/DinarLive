import type { Language } from '../hooks/useLanguage';

// The app's "ku" identifies Sorani. Intl defaults "ku" to Latin-script Kurmanji.
const sorani = 'ckb-IQ-u-nu-latn';
const supportsSorani = Intl.DateTimeFormat.supportedLocalesOf(sorani).length > 0;

export function formatMarketDate(date: Date, language: Language, compact = false): string {
  if (language === 'ku') {
    if (compact || !supportsSorani) {
      const day = String(date.getUTCDate()).padStart(2, '0');
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      return compact ? `${day}/${month}` : `${day}/${month}/${date.getUTCFullYear()}`;
    }
    return date.toLocaleDateString(sorani, { dateStyle: 'long', timeZone: 'UTC' });
  }

  return date.toLocaleDateString(language, compact
    ? { month: 'short', day: 'numeric', timeZone: 'UTC' }
    : { dateStyle: 'medium', timeZone: 'UTC' });
}
