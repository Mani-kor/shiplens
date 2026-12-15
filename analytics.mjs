export function parseCSV(source) {
  const result = [], rows = [];
  let row = [], field = '', quoted = false;
  const end = () => { row.push(field); field = ''; if (row.some(x => x !== '')) rows.push(row); row = []; };
  source = source.replace(/^\uFEFF/, '');
  for (let i=0;i<source.length;i++) {
    const c = source[i];
    if (c === '"') {
      if (quoted && source[i+1] === '"') { field += '"'; i++; } else quoted = !quoted;
    } else if (c === ',' && !quoted) { row.push(field); field = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) { if (c === '\r' && source[i+1] === '\n') i++; end(); }
    else field += c;
  }
  if (quoted) throw Error('The CSV contains an unclosed quoted field.');
  end();
  const columns = (rows.shift() ?? []).map(x => x.trim().toLowerCase());
  const required = ['order_id','city','order_status','expected_delivery_date','actual_delivery_date'];
  const absent = required.filter(x => !columns.includes(x));
  if (absent.length) throw Error('Missing columns: ' + absent.join(', '));
  for (const [i, cells] of rows.entries()) {
    if (cells.length !== columns.length) throw Error('Uneven field count in data record ' + (i+1));
    result.push(Object.fromEntries(columns.map((key,j) => [key,cells[j].trim()])));
  }
  return result;
}
const time = str => {
  if (!str) return NaN;
  const iso = str.replace(' ', 'T');
  return Date.parse(/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(iso) ? iso+'Z' : iso);
};
export function clean(rows) {
  const byId = new Map(), conflictIds = new Set();
  const quality = { duplicate:0, conflict:0, missingId:0, invalidDates:0 };
  for (const row of rows) {
    const id = row.order_id;
    if (!id) { quality.missingId++; continue; }
    const signature = JSON.stringify(['city','delivery_type','order_status','order_date','expected_delivery_date','actual_delivery_date'].map(k => row[k] ?? ''));
    const prev = byId.get(id);
    if (!prev) byId.set(id, {row,signature});
    else if (prev.signature === signature) quality.duplicate++;
    else conflictIds.add(id);
  }
  quality.conflict = conflictIds.size;
  const orders = [];
  for (const [id,{row}] of byId) {
    if (conflictIds.has(id)) continue;
    const delivered = row.order_status.toLowerCase() === 'delivered';
    const expected = time(row.expected_delivery_date), actual = time(row.actual_delivery_date);
    const valid = delivered && Number.isFinite(expected) && Number.isFinite(actual);
    if (delivered && !valid) quality.invalidDates++;
    orders.push({city:row.city || 'Unknown', mode:row.delivery_type || 'Unknown', month:(row.order_date || '').slice(0,7),
      delivered, valid, late: valid && actual > expected, cancelled:row.order_status.toLowerCase() === 'cancelled'});
  }
  return { orders, quality };
}
export function summarize(orders) {
  const distinct = new Map();
  let late = 0, valid = 0, cancelled = 0;
  for (const o of orders) {
    cancelled += Number(o.cancelled);
    if (!o.valid) continue;
    valid++; late += Number(o.late);
    const city = distinct.get(o.city) ?? { city:o.city, valid:0, late:0 };
    city.valid++; city.late += Number(o.late); distinct.set(o.city,city);
  }
  return {count:orders.length, valid, late, cancelled, cities:[...distinct.values()].sort((a,b)=>b.late/b.valid-a.late/a.valid || b.valid-a.valid)};
}
export function watchlist(orders, cutoff=0.2, minimum=25) {
  const groups = new Map();
  for (const o of orders) {
    if (!o.valid) continue;
    const k = JSON.stringify([o.city,o.mode]);
    const g = groups.get(k) ?? {city:o.city, mode:o.mode, deliveries:0, late:0};
    g.deliveries++; g.late += Number(o.late); groups.set(k,g);
  }
  return [...groups.values()].map(g=>({...g, rate:g.late/g.deliveries}))
    .filter(g=>g.deliveries>=minimum && g.rate>=cutoff).sort((a,b)=>b.rate-a.rate || b.deliveries-a.deliveries);
}
