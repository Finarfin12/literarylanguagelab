// Klien Supabase palsu di memori untuk uji unit alat MCP (bukan produksi, tanpa jaringan).
// Meniru bagian PostgREST yang dipakai alat: select/insert/update/upsert/delete + filter, order, range, count, single/maybeSingle.
// Baris uji bebas bentuk (any) supaya pernyataan di berkas uji tetap ringkas.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Filter = (r: Row) => boolean;

export function createFakeSupabase(seed: Record<string, Row[]>) {
  const tables: Record<string, Row[]> = Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, v.map((r) => ({ ...r }))]));
  const calls: { table: string; op: string; payload?: unknown }[] = [];
  let idCounter = 1000;

  function builder(table: string) {
    if (!(table in tables)) return missingTable() as never;
    let op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
    let payload: unknown = null;
    let upsertKey = "";
    let ignoreDup = false;
    const filters: Filter[] = [];
    let orderBy: { col: string; asc: boolean } | null = null;
    let from = 0;
    let to = Infinity;
    let head = false;
    let wantCount = false;
    let returning = false;
    let columns: string[] | null = null;
    let single: "none" | "single" | "maybe" = "none";

    const b: Record<string, unknown> = {};
    const chain = (fn: (...a: never[]) => void) => (...a: never[]) => {
      fn(...a);
      return b;
    };
    b.select = (cols?: string, opts?: { count?: string; head?: boolean }) => {
      // Proyeksi kolom seperti PostgREST: kolom yang tidak diminta tidak ikut (penting untuk menguji kebocoran api_key_encrypted).
      columns = cols && cols.trim() !== "*" ? cols.split(",").map((c) => c.trim()).filter(Boolean) : null;
      if (op === "select") {
        wantCount = opts?.count === "exact";
        head = !!opts?.head;
      } else returning = true;
      return b;
    };
    b.insert = chain(((rows: unknown) => { op = "insert"; payload = rows; }) as never);
    b.update = chain(((vals: unknown) => { op = "update"; payload = vals; }) as never);
    b.upsert = chain(((rows: unknown, o?: { onConflict?: string; ignoreDuplicates?: boolean }) => { op = "upsert"; payload = rows; upsertKey = o?.onConflict || "id"; ignoreDup = !!o?.ignoreDuplicates; }) as never);
    b.delete = chain((() => { op = "delete"; }) as never);
    b.eq = chain(((c: string, v: unknown) => filters.push((r) => r[c] === v)) as never);
    b.neq = chain(((c: string, v: unknown) => filters.push((r) => r[c] !== v)) as never);
    b.is = chain(((c: string, v: unknown) => filters.push((r) => (v === null ? r[c] == null : r[c] === v))) as never);
    b.in = chain(((c: string, v: unknown[]) => filters.push((r) => v.includes(r[c]))) as never);
    b.gte = chain(((c: string, v: string) => filters.push((r) => String(r[c] ?? "") >= v)) as never);
    b.lte = chain(((c: string, v: string) => filters.push((r) => String(r[c] ?? "") <= v)) as never);
    b.gt = chain(((c: string, v: string) => filters.push((r) => String(r[c] ?? "") > v)) as never);
    b.lt = chain(((c: string, v: string) => filters.push((r) => String(r[c] ?? "") < v)) as never);
    b.ilike = chain(((c: string, pat: string) => {
      const re = new RegExp("^" + pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i");
      filters.push((r) => re.test(String(r[c] ?? "")));
    }) as never);
    b.contains = chain(((c: string, v: unknown[]) => filters.push((r) => Array.isArray(r[c]) && v.every((x) => (r[c] as unknown[]).includes(x)))) as never);
    b.match = chain(((o: Record<string, unknown>) => filters.push((r) => Object.entries(o).every(([k, v]) => r[k] === v))) as never);
    b.or = chain((() => undefined) as never);
    b.order = chain(((c: string, o?: { ascending?: boolean }) => { orderBy = { col: c, asc: o?.ascending !== false }; }) as never);
    b.range = chain(((a: number, z: number) => { from = a; to = z; }) as never);
    b.limit = chain(((n: number) => { to = from + n - 1; }) as never);
    b.single = () => { single = "single"; return b; };
    b.maybeSingle = () => { single = "maybe"; return b; };

    function run() {
      calls.push({ table, op, payload });
      const rows = tables[table];
      const matching = rows.filter((r) => filters.every((f) => f(r)));
      if (op === "select") {
        let out = matching.slice();
        if (orderBy) {
          const { col, asc } = orderBy;
          out.sort((x, y) => (String(x[col] ?? "") < String(y[col] ?? "") ? -1 : String(x[col] ?? "") > String(y[col] ?? "") ? 1 : 0) * (asc ? 1 : -1));
        }
        const total = out.length;
        out = out.slice(from, to === Infinity ? undefined : to + 1);
        return finish(head ? [] : out, wantCount ? total : null);
      }
      if (op === "insert") {
        const list = (Array.isArray(payload) ? payload : [payload]) as Row[];
        const made = list.map((r) => ({ id: `00000000-0000-4000-9000-${String(idCounter++).padStart(12, "0")}`, ...r }));
        rows.push(...made);
        return finish(returning ? made : null, null);
      }
      if (op === "upsert") {
        const list = (Array.isArray(payload) ? payload : [payload]) as Row[];
        const keys = upsertKey.split(",");
        for (const r of list) {
          const hit = rows.find((x) => keys.every((k) => x[k] === r[k]));
          if (hit) {
            if (!ignoreDup) Object.assign(hit, r);
          } else rows.push({ id: `00000000-0000-4000-9000-${String(idCounter++).padStart(12, "0")}`, ...r });
        }
        return finish(null, null);
      }
      if (op === "update") {
        for (const r of matching) Object.assign(r, payload as Row);
        return finish(returning ? matching : null, null);
      }
      // delete
      tables[table] = rows.filter((r) => !matching.includes(r));
      return finish(null, null);
    }
    function finish(rows: Row[] | null, count: number | null) {
      const cols = columns;
      const data = rows && cols ? rows.map((r) => Object.fromEntries(cols.filter((c) => c in r).map((c) => [c, r[c]]))) : rows;
      if (single !== "none") {
        const first = data?.[0] ?? null;
        if (!first && single === "single") return { data: null, error: { code: "PGRST116", message: "no rows" }, count };
        return { data: first, error: null, count };
      }
      return { data, error: null, count };
    }
    b.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve(run()).then(resolve, reject);
    return b as never;
  }
  // Tabel yang tidak ada: setiap rantai metode berakhir dengan galat 42P01 seperti PostgREST.
  const missingTable = (): unknown => {
    const p: unknown = new Proxy({}, {
      get: (_t, k) => (k === "then" ? (res: (v: unknown) => unknown) => Promise.resolve({ data: null, error: { code: "42P01", message: "relation does not exist" }, count: null }).then(res) : () => p),
    });
    return p;
  };

  // `tables` bertipe any agar berkas uji bisa mengakses/mengubah baris tanpa anotasi panjang.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { client: { from: builder } as never, tables: tables as Record<string, any>, calls };
}
