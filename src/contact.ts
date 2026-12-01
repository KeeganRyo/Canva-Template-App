/** "0812 3456 7890" / "+62 812-3456-7890" / "62812..." → "6281234567890" (format wa.me). */
export function waDigits(raw: string): string {
  let d = raw.replace(/[^\d]/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = `62${d.slice(1)}`;
  else if (d.startsWith('8')) d = `62${d}`;
  return d;
}

/** "6281234567890" → "+62 812-3456-7890" */
export function waDisplay(raw: string): string {
  const d = waDigits(raw);
  if (!d) return '';
  if (!d.startsWith('62')) return `+${d}`;
  const rest = d.slice(2);
  const parts = [rest.slice(0, 3), rest.slice(3, 7), rest.slice(7)].filter(Boolean);
  return `+62 ${parts.join('-')}`;
}

export function waLink(raw: string, message = ''): string {
  const d = waDigits(raw);
  if (!d) return '';
  return `https://wa.me/${d}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}
