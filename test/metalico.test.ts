import { describe, expect, it, vi } from 'vitest';
import { decodeCodesInput, encodeCodesInput } from '../src/codesInput';
import { loadConfig, type Env } from '../src/config';
import {
  appendRows,
  buildMetalicoRows,
  defaultMetalicoSettings,
  METALICO,
  METALICO_COLUMNS,
  metalicoCode,
  readMetalicoSettings,
  validateMetalicoSettings,
} from '../src/metalico';
import { KV_KEYS, runSync } from '../src/sync';
import { TEAMSHARE_COLUMNS } from '../src/teamshareColumns';

class MemKV {
  store = new Map<string, string>();
  async get(key: string) {
    return this.store.get(key) ?? null;
  }
  async put(key: string, value: string) {
    this.store.set(key, value);
  }
}

const on = (over: Partial<ReturnType<typeof defaultMetalicoSettings>> = {}) => ({ ...defaultMetalicoSettings(), enabled: true, ...over });

describe('date Metalico', () => {
  it('are produsele din catalog, cu coduri unice și fără prețuri', () => {
    const codes = METALICO.products.map((p) => p.c);
    expect(codes.length).toBeGreaterThan(1500);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toContain('FPK 405 06 PG');
    expect(codes).toContain('DKL 400 PG'); // din catalog, cerut în lista de prețuri ca DKL 40 PG
    expect(JSON.stringify(METALICO)).not.toMatch(/pre[tț]/i);
  });

  it('fiecare poză din date există în public/poze/metalico', async () => {
    const { existsSync } = await import('node:fs');
    const all = new Set(METALICO.products.flatMap((p) => p.p ?? []));
    expect(all.size).toBeGreaterThan(90);
    for (const f of all) expect(existsSync(new URL('../public/poze/metalico/' + f, import.meta.url)), f).toBe(true);
  });

  it('folosește doar coloane care există în șablonul Teamshare', () => {
    const cols = new Set(TEAMSHARE_COLUMNS);
    for (const c of Object.values(METALICO_COLUMNS)) expect(cols.has(c.column), c.column).toBe(true);
    const row = buildMetalicoRows(on({ categories: { 'Jgheaburi de cabluri': 'Jgheaburi' } }))[0];
    for (const k of Object.keys(row.cells)) expect(cols.has(k), k).toBe(true);
  });
});

describe('buildMetalicoRows', () => {
  it('nu pune nimic cât timp e oprit (implicit)', () => {
    expect(defaultMetalicoSettings().enabled).toBe(false);
    expect(buildMetalicoRows(defaultMetalicoSettings())).toEqual([]);
  });

  it('construiește codul, coloanele, descrierea și categoria pe familie', () => {
    expect(metalicoCode('MT-', 'FPK 405 06 PG')).toBe('MT-FPK 405 06 PG');
    expect(metalicoCode('', ' C 4141A.60  20 PG ')).toBe('C 4141A.60 20 PG'); // prefix gol: codul exact al producătorului
    const rows = buildMetalicoRows(on({ categories: { 'Jgheaburi de cabluri': 'Jgheaburi/Metalice' }, excluded: ['FPK 410 06 PG'] }));
    expect(rows.length).toBe(METALICO.products.length - 1);
    expect(rows.find((r) => r.supplierCode === 'FPK 410 06 PG')).toBeUndefined();
    const r = rows.find((x) => x.supplierCode === 'FPK 405 06 PG')!;
    expect(r.cells).toMatchObject({
      ProductCode: 'MT-FPK 405 06 PG',
      BrandName: 'Metalico',
      'Cod Furnizor: - P39324': 'FPK 405 06 PG',
      'Latime - P39736': '50 mm',
      'Grosime metal: - P39447': '0,6 mm',
      'Inaltime - P39735': 'H40',
      Weight: '0.56',
      Category: 'Jgheaburi/Metalice',
    });
    expect(r.cells.Description).toContain('<li>Lățime: 50 mm</li>');
    expect(r.cells['ProductImage - P39360']).toBeUndefined(); // FPK nu are poze: rămâne fără
    const w = rows.find((x) => x.supplierCode === 'WBH 10 PG')!;
    expect(w.cells['ProductImage - P39360']).toBe('https://feed-produse.catalincherciu90.workers.dev/poze/metalico/wbh-1.jpg');
    expect(w.cells['AddImages - P39379']).toBe(
      'https://feed-produse.catalincherciu90.workers.dev/poze/metalico/wbh-2.jpg#https://feed-produse.catalincherciu90.workers.dev/poze/metalico/wbh-montaj.jpg',
    );
    const k = rows.find((x) => x.supplierCode === 'KA90 610 08 PG')!;
    expect(k.cells['ProductImage - P39360']).toMatch(/ka90-h60\.jpg$/); // poza după înălțime (H60)
    expect(r.cells.Description).toContain('<li>Înălțime laterală: 40 mm</li>');
  });
});

describe('appendRows', () => {
  it('adaugă rândurile Metalico la tabelul Braytron fără să mute coloanele existente', () => {
    const table = [['ProductCode', 'Category'], ['BR-1', 'Lămpi']];
    const rows = appendRows(table, [{ ProductCode: 'MT-A', ProductName: 'Jgheab', Category: 'Jgheaburi' }], TEAMSHARE_COLUMNS);
    expect(rows[0]).toEqual(['ProductCode', 'Category', 'ProductName']);
    expect(rows[1]).toEqual(['BR-1', 'Lămpi', '']);
    expect(rows[2]).toEqual(['MT-A', 'Jgheaburi', 'Jgheab']);
    expect(appendRows(null, [], TEAMSHARE_COLUMNS)).toEqual([['ProductCode']]);
  });
});

describe('validateMetalicoSettings', () => {
  it('acceptă setări corecte și respinge coduri, familii sau prefixe greșite', () => {
    expect(validateMetalicoSettings({ enabled: true, prefix: 'MT-', excluded: ['FPK 405 06 PG'], categories: { Profile: ' Profile ' } })).toEqual({
      enabled: true,
      prefix: 'MT-',
      excluded: ['FPK 405 06 PG'],
      categories: { Profile: 'Profile' },
    });
    expect(() => validateMetalicoSettings({ enabled: 'da' })).toThrow(/enabled/);
    expect(() => validateMetalicoSettings({ enabled: true, prefix: 'M T' })).toThrow(/Prefixul/);
    expect(() => validateMetalicoSettings({ enabled: true, excluded: ['NU EXISTA'] })).toThrow(/necunoscut/);
    expect(() => validateMetalicoSettings({ enabled: true, categories: { Altceva: 'x' } })).toThrow(/Familie/);
    expect(readMetalicoSettings('stricat')).toEqual(defaultMetalicoSettings());
  });

  it('ajunge la sincronizare în inputul comprimat', async () => {
    const input = await encodeCodesInput({ savedAt: 1, codes: ['A'], metalico: { ...on(), savedAt: 5 } });
    const back = await decodeCodesInput(input!);
    expect(back?.metalico).toMatchObject({ enabled: true, savedAt: 5, prefix: 'MT-' });
  });
});

describe('runSync: Metalico în /date-tehnice.xml', () => {
  const SAMPLE = `<catalog><produs><cod>0012</cod><denumire>X</denumire><stoc>25</stoc></produs><produs><cod>0013</cod><denumire>Y</denumire><stoc>2</stoc></produs></catalog>`;
  const BAPP = `<response><products><product><code>0012</code><code_ean>1</code_ean><photos></photos>
<sections><section><categories><category><attributes><attribute><slug>body_color</slug><title>Culoarea corpului</title><value>White</value></attribute></attributes></category></categories></section></sections></product></products></response>`;
  const env = { SOURCE_URL: 'https://exemplu.ro/feed.xml', CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '' } as unknown as Env;

  it('pune produsele Metalico lângă cele Braytron', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify(['0012']));
    kv.store.set(KV_KEYS.metalico, JSON.stringify({ ...on(), savedAt: 1 }));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    const s = await runSync(loadConfig(env), kv);
    vi.unstubAllGlobals();
    expect(s.error).toBeUndefined();
    expect(s.techFeed).toMatchObject({ products: 1, metalico: METALICO.products.length });
    const xml = kv.store.get(KV_KEYS.techFeed)!;
    expect(xml).toContain('<Product_Code><![CDATA[BR-0012]]></Product_Code>');
    expect(xml).toContain('<Product_Code><![CDATA[MT-FPK 405 06 PG]]></Product_Code>');
    expect(xml).toContain('<BrandName><![CDATA[Metalico]]></BrandName>');
  });

  it('setările trimise de panou au prioritate; fără listă Braytron feed-ul are doar Metalico', async () => {
    const kv = new MemKV();
    const input = await encodeCodesInput({ savedAt: 0, codes: [], metalico: { ...on({ prefix: 'MET-' }), savedAt: 9 } });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    const s = await runSync(loadConfig({ ...env, FEED_CODES_INPUT: input! } as Env), kv);
    vi.unstubAllGlobals();
    expect(s.techFeed).toMatchObject({ codes: 0, products: 0, metalico: METALICO.products.length });
    expect(kv.store.get(KV_KEYS.techFeed)).toContain('MET-FPK 405 06 PG');
    expect(kv.store.has(KV_KEYS.bappFeedCodes)).toBe(false); // comanda fără listă nu scrie o listă goală
  });

  it('oprirea din panou scoate produsele din feed', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.metalico, JSON.stringify({ ...on(), savedAt: 1 }));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    await runSync(loadConfig(env), kv);
    expect(kv.store.get(KV_KEYS.techFeed)).toContain('MT-FPK');
    kv.store.set(KV_KEYS.metalico, JSON.stringify({ ...defaultMetalicoSettings(), savedAt: 2 }));
    const s = await runSync(loadConfig(env), kv);
    vi.unstubAllGlobals();
    expect(s.techFeed).toMatchObject({ metalico: 0 });
    expect(kv.store.get(KV_KEYS.techFeed)).not.toContain('MT-FPK');
  });
});
