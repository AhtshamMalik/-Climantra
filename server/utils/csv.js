export function toCsv(rows, columns) {
  const escapeCell = (val) => {
    const s = val == null ? '' : String(val);
    // Guard against spreadsheet formula injection
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    if (/[",\r\n]/.test(safe)) {
      return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
  };
  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => escapeCell(typeof c.get === 'function' ? c.get(row) : row[c.key])).join(',')
  );
  return [header, ...lines].join('\r\n');
}
