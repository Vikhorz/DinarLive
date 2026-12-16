const flags: Record<string, string> = { USD: 'us', IQD: 'iq', EUR: 'eu', IRT: 'ir', GBP: 'gb', TRY: 'tr' };

export function Flag({ code }: { code: string }) {
  return <span aria-hidden="true" className={'flag flag-' + flags[code]} />;
}
