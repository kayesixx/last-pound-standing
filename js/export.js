function entriesToCsv(entries, includeRound = false) {
  const headers = ['date', 'time', 'type', 'category', 'label', 'amount', 'night_out'];
  if (includeRound) headers.push('round');
  const categories = {food: 'Food', out: 'Going out', travel: 'Transport', shop: 'Shopping', bills: 'Bills', other: 'Other'};
  const quote = value => {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const rows = [...entries].sort((a, b) => {
    const dateOrder = String(a.d || '').localeCompare(String(b.d || ''));
    return dateOrder || (a.ts || 0) - (b.ts || 0);
  }).map(entry => {
    const date = String(entry.d || '');
    const time = entry.ts ? new Date(entry.ts).toTimeString().slice(0, 5) : '';
    const row = [
      date,
      time,
      entry.k === 'heal' ? 'income' : 'spend',
      entry.k === 'heal' ? '' : categories[entry.c] || entry.c || '',
      entry.l || '',
      Math.abs(Number(entry.a) || 0).toFixed(2),
      entry.n ? 'true' : 'false'
    ];
    if (includeRound) row.push(entry.round ?? '');
    return row.map(quote).join(',');
  });
  return [headers.join(','), ...rows].join('\r\n');
}

window.entriesToCsv = entriesToCsv;
