import { encodeCodesInput } from '../src/codesInput';
import { describe, expect, it, vi } from 'vitest';
import { CelClient } from '../src/cel';
import { bigImageUrl, buildCelFeed, celStock, celStockFor, collapseDuplicateTags, priceWithGreenTax } from '../src/celFeed';
import { buildClientFeed, isAvailable } from '../src/clientFeed';
import { loadConfig, type Env } from '../src/config';
import { countGallery, fileUrls, parseFeed, parseNumber } from '../src/source';
import { buildSiteMedia, buildSnapshot, commonPrefix, KV_KEYS, planCelUpdates, runSync } from '../src/sync';

class MemKV {
  store = new Map<string, string>();
  async get(key: string) {
    return this.store.get(key) ?? null;
  }
  async put(key: string, value: string) {
    this.store.set(key, value);
  }
}

const SAMPLE = `<?xml version="1.0"?>
<catalog>
  <produs><cod>Cod</cod><denumire>Denumire</denumire><stoc>Stoc</stoc></produs>
  <produs><cod>0012</cod><denumire>Periuță &amp; pastă</denumire><stoc>25</stoc><pret>12,50</pret><ean>594</ean></produs>
  <produs><cod>0013</cod><denumire>Ață dentară</denumire><stoc>9</stoc><pret>8</pret></produs>
  <produs><cod>0014</cod><denumire>Exact 10</denumire><stoc>10</stoc></produs>
  <produs><cod>0015</cod><denumire>Fără stoc</denumire><stoc></stoc></produs>
  <produs><denumire>Fără cod</denumire><stoc>3</stoc></produs>
</catalog>`;

const baseEnv = { SOURCE_URL: 'https://exemplu.ro/feed.xml', CLIENT_FEED_EXTRA_FIELDS: 'ean' } as unknown as Env;

describe('parseNumber', () => {
  it('înțelege formatele uzuale', () => {
    expect(parseNumber('12')).toBe(12);
    expect(parseNumber('1.234,50')).toBe(1234.5);
    expect(parseNumber('1,234.50')).toBe(1234.5);
    expect(parseNumber('199.99 RON')).toBe(199.99);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
});

describe('parseFeed', () => {
  it('detectează automat produsele și câmpurile', () => {
    const r = parseFeed(SAMPLE, loadConfig(baseEnv));
    expect(r.fieldsUsed).toMatchObject({ sku: 'cod', stock: 'stoc', name: 'denumire', price: 'pret' });
    expect(r.products.map((p) => p.sku)).toEqual(['0012', '0013', '0014', '0015']);
    expect(r.products[0]).toMatchObject({ stock: 25, price: 12.5, extra: { ean: '594' } });
    expect(r.products[3].stock).toBeNull();
    expect(r.skippedNoSku).toBe(1);
    expect(r.skippedHeader).toBe(1);
  });

  it('dă o eroare clară când nu găsește câmpul de stoc', () => {
    const xml = '<a><p><cod>1</cod><x>2</x></p><p><cod>2</cod><x>3</x></p></a>';
    expect(() => parseFeed(xml, loadConfig(baseEnv))).toThrow(/FIELD_STOCK/);
  });
});

describe('disponibilitate', () => {
  it('sub 10 bucăți = indisponibil, 10 sau peste = disponibil', () => {
    expect(isAvailable(9, 10)).toBe(false);
    expect(isAvailable(10, 10)).toBe(true);
    expect(isAvailable(null, 10)).toBe(false);
  });

  it('feed-ul clienților nu conține stocul real', () => {
    const { products } = parseFeed(SAMPLE, loadConfig(baseEnv));
    // câmpul File (fișe pe site) lipsește în acest feed: nu știm, deci hasFile rămâne nedefinit
    expect(products[0].hasFile).toBeUndefined();
    const xml = buildClientFeed(products, 10, '2026-11-05T10:00:00Z');
    expect(xml).toContain('<cod>0012</cod>');
    expect(xml).toContain('Periuță &amp; pastă');
    expect(xml).toContain('<ean>594</ean>');
    expect(xml).not.toMatch(/<stoc>/);
    expect(xml.match(/<disponibil>da<\/disponibil>/g)).toHaveLength(2);
    expect(xml.match(/<disponibil>nu<\/disponibil>/g)).toHaveLength(2);
  });
});

describe('planCelUpdates', () => {
  const products = [
    { sku: 'A', name: '', stock: 5, price: null, extra: {} },
    { sku: 'B', name: '', stock: 20, price: null, extra: {} },
    { sku: 'C', name: '', stock: null, price: null, extra: {} },
  ];

  it('trimite doar ce s-a schimbat și pune 0 la produsele dispărute', () => {
    const plan = planCelUpdates(products, { A: 5, B: 18, Z: 4 }, { minStock: 0, buffer: 0, zeroMissing: true, full: false });
    expect(plan.updates).toEqual([
      { products_model: 'B', stoc: 20 },
      { products_model: 'Z', stoc: 0 },
    ]);
    expect(plan.zeroed).toEqual(['Z']);
  });

  it('sub prag trimite 0 pe CEL, ca produsul să nu poată fi comandat', () => {
    const items = [
      { sku: 'A', name: '', stock: 9, price: null, extra: {} },
      { sku: 'B', name: '', stock: 10, price: null, extra: {} },
      { sku: 'C', name: '', stock: 294, price: null, extra: {} },
    ];
    const plan = planCelUpdates(items, {}, { minStock: 10, buffer: 0, zeroMissing: true, full: true });
    expect(plan.updates).toEqual([
      { products_model: 'A', stoc: 0 },
      { products_model: 'B', stoc: 10 },
      { products_model: 'C', stoc: 294 },
    ]);
  });

  it('o comandă care coboară stocul sub prag e permisă, blocarea vine la sincronizarea următoare', () => {
    const opts = { minStock: 10, buffer: 0, zeroMissing: true, full: false };
    // Sincronizare: 12 în stoc => pe CEL apar toate 12, deci o comandă de 5 poate fi plasată.
    const first = planCelUpdates([{ sku: 'A', name: '', stock: 12, price: null, extra: {} }], {}, opts);
    expect(first.updates).toEqual([{ products_model: 'A', stoc: 12 }]);
    // După comandă feed-ul arată 7 => sub prag, produsul se blochează pe CEL.
    const next = planCelUpdates([{ sku: 'A', name: '', stock: 7, price: null, extra: {} }], { A: 12 }, opts);
    expect(next.updates).toEqual([{ products_model: 'A', stoc: 0 }]);
  });

  it('aplică rezerva și nu coboară sub 0', () => {
    const plan = planCelUpdates(products, {}, { minStock: 0, buffer: 10, zeroMissing: true, full: true });
    expect(plan.updates).toEqual([
      { products_model: 'A', stoc: 0 },
      { products_model: 'B', stoc: 10 },
    ]);
  });
});

describe('runSync', () => {
  function celFetch() {
    return vi.fn(async (url: string, init: RequestInit) => {
      const body = new URLSearchParams(init.body as string);
      if (url.endsWith('login/actionLogin/')) {
        return new Response(JSON.stringify({ error: 0, tokenStatus: 1, message: 'TOKEN' }));
      }
      const sent = JSON.parse(body.get('products')!);
      expect((init.headers as Record<string, string>).AUTH).toBe('Bearer TOKEN');
      return new Response(
        JSON.stringify({ error: 0, tokenStatus: 1, message: { updated: sent.map((p: any) => p.products_model), bad_list: [] } }),
      );
    });
  }

  it('generează feed-ul și trimite stocul pe CEL', async () => {
    const kv = new MemKV();
    const cel = celFetch();
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === baseEnv.SOURCE_URL) return new Response(SAMPLE);
      return cel(url, init!);
    });
    vi.stubGlobal('fetch', fetchMock);
    const config = loadConfig({ ...baseEnv, CEL_USERNAME: 'u', CEL_PASSWORD: 'p' } as Env);

    const s1 = await runSync(config, kv, new Date('2026-11-05T10:00:00Z'));
    expect(s1.ok).toBe(true);
    expect(s1.cel).toMatchObject({ mode: 'full', sent: 3, updated: 3 });
    expect(kv.store.get(KV_KEYS.feed)).toContain('<produs>');
    expect(kv.store.get(KV_KEYS.celFeed)).toContain('<catalog>');
    expect(s1.celFeed).toMatchObject({ products: 4, orderable: 1, blockedNoPrice: 2 }); // 0014 și 0015 nu au preț

    // Implicit (CEL_PUSH_ALL): a doua rulare retrimite tot, ca CEL să oglindească feed-ul.
    const s2 = await runSync(config, kv, new Date('2026-11-05T10:15:00Z'));
    expect(s2.cel).toMatchObject({ mode: 'full', sent: 3 });

    // Cu CEL_PUSH_ALL=false: a doua rulare fără modificări nu trimite nimic.
    const diffConfig = loadConfig({ ...baseEnv, CEL_USERNAME: 'u', CEL_PASSWORD: 'p', CEL_PUSH_ALL: 'false' } as Env);
    const s3 = await runSync(diffConfig, kv, new Date('2026-11-05T10:30:00Z'));
    expect(s3.cel).toMatchObject({ mode: 'diff', sent: 0 });
    vi.unstubAllGlobals();
  });

  it('se oprește dacă feed-ul scade brusc', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.lastCount, '100');
    kv.store.set(KV_KEYS.feed, 'VECHI');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(SAMPLE)));
    const s = await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false' } as Env), kv);
    expect(s.ok).toBe(false);
    expect(s.error).toMatch(/oprit sincronizarea/);
    expect(kv.store.get(KV_KEYS.feed)).toBe('VECHI');
    vi.unstubAllGlobals();
  });
});

describe('CelClient', () => {
  it('regenerează token-ul când CEL îl respinge', async () => {
    const kv = new MemKV();
    kv.store.set('cel:token', 'EXPIRAT');
    let logins = 0;
    const fetchFn = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('login/actionLogin/')) {
        logins++;
        return new Response(JSON.stringify({ error: 0, tokenStatus: 1, message: 'NOU' }));
      }
      const auth = (init.headers as Record<string, string>).AUTH;
      if (auth === 'Bearer EXPIRAT') return new Response(JSON.stringify({ error: 403, tokenStatus: 0, message: 'token' }));
      return new Response(JSON.stringify({ error: 0, tokenStatus: 1, message: { updated: ['A'], bad_list: [] } }));
    });
    const config = loadConfig({ ...baseEnv, CEL_USERNAME: 'u', CEL_PASSWORD: 'p' } as Env);
    const client = new CelClient(config, kv, fetchFn as unknown as typeof fetch);
    const res = await client.updateStock([{ products_model: 'A', stoc: 3 }]);
    expect(res.updated).toBe(1);
    expect(logins).toBe(1);
  });
});

describe('feed CEL', () => {
  it('sub prag sau stoc necunoscut => 0, altfel stocul real minus rezerva', () => {
    expect(celStock(9, 10, 0)).toBe(0);
    expect(celStock(10, 10, 0)).toBe(10);
    expect(celStock(null, 10, 0)).toBe(0);
    expect(celStock(25, 10, 5)).toBe(20);
  });

  it('păstrează structura sursei, scoate rândul de titluri și transformă stocul', () => {
    const r = parseFeed(SAMPLE, loadConfig(baseEnv));
    const xml = buildCelFeed(r.rawItems, r.products, {
      stockField: 'stoc', rootTag: r.tags.root, itemTag: r.tags.item, minStock: 10, buffer: 0, requirePrice: false,
    });
    expect(r.tags).toEqual({ root: 'catalog', item: 'produs' });
    expect(xml.startsWith('<?xml')).toBe(true);
    expect(xml).not.toContain('<![CDATA[Cod]]>');
    expect(xml).toContain('<cod><![CDATA[0012]]></cod>');
    expect(xml).toContain('<stoc><![CDATA[25]]></stoc>');
    expect(xml).toContain('<stoc><![CDATA[0]]></stoc>'); // 9 bucăți
    expect(xml).toContain('<pret><![CDATA[12,50]]></pret>'); // celelalte câmpuri rămân neschimbate
    expect(xml.match(/<produs>/g)).toHaveLength(4);
  });

  it('produsele fără preț valid primesc 0 pe CEL, chiar cu stoc mare', () => {
    const rules = { minStock: 10, buffer: 0, requirePrice: true };
    const base = { sku: 'A', name: '', stock: 600, extra: {} };
    expect(celStockFor({ ...base, price: 0 }, rules)).toBe(0);
    expect(celStockFor({ ...base, price: null }, rules)).toBe(0);
    expect(celStockFor({ ...base, price: 10.89 }, rules)).toBe(600);
    expect(celStockFor({ ...base, price: 0 }, { ...rules, requirePrice: false })).toBe(600);
  });

  it('nu strică textele care conțin ]]>', () => {
    const xml = buildCelFeed([{ cod: 'A', desc: 'x ]]> y', stoc: '5' }], [{ sku: 'A', name: '', stock: 50, price: null, extra: {} }], {
      stockField: 'stoc', rootTag: 'products', itemTag: 'product', minStock: 10, buffer: 0, requirePrice: false,
    });
    const back = parseFeed(xml, loadConfig({ SOURCE_URL: 'x', SOURCE_ITEM_PATH: 'products.product', FIELD_SKU: 'cod', FIELD_STOCK: 'stoc' } as unknown as Env));
    expect(back.rawItems[0].desc).toBe('x ]]> y');
    expect(back.products[0].stock).toBe(50);
  });
});

describe('runSync cu setări și excepții din panou', () => {
  it('aplică setările din panou, excepțiile și scrie istoricul și lista de produse', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.settings, JSON.stringify({ availableMinStock: 5, celMinStock: 5, celStockBuffer: 0, celMaxStock: 20, celBlockZeroPrice: false }));
    kv.store.set(KV_KEYS.overrides, JSON.stringify({ '0012': { cel: 'block' }, '0013': { client: 'block' } }));
    vi.stubGlobal('fetch', vi.fn(async () => new Response(SAMPLE)));
    const s = await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false' } as Env), kv);
    expect(s.ok).toBe(true);
    expect(s.settings).toMatchObject({ availableMinStock: 5, source: 'panou' });
    expect(s.overrides).toBe(2);
    const snap = JSON.parse(kv.store.get(KV_KEYS.snapshot)!);
    const row = (sku: string) => snap.rows.find((r: unknown[]) => r[0] === sku);
    expect(row('0012').slice(4, 6)).toEqual([0, 'blocat']); // blocat manual pe CEL, deși are 25 buc.
    expect(row('0013').slice(4, 8)).toEqual([9, 'ok', 0, 'blocat']); // 9 >= prag 5 pe CEL, dar blocat la clienți
    expect(row('0014').slice(4, 6)).toEqual([10, 'ok']);
    expect(kv.store.get(KV_KEYS.celFeed)).not.toContain('<stoc><![CDATA[25]]></stoc>'); // 0012 e blocat; nimic peste limita de 20
    expect(kv.store.get(KV_KEYS.feed)).toMatch(/<cod>0013<\/cod>[\s\S]*?<disponibil>nu<\/disponibil>/);
    expect(kv.store.get(KV_KEYS.celFeed)).toMatch(/<!\[CDATA\[0012\]\]>[\s\S]*?<stoc><!\[CDATA\[0\]\]><\/stoc>/);
    const history = JSON.parse(kv.store.get(KV_KEYS.history)!);
    expect(history[0]).toMatchObject({ ok: true, products: 4 });
    vi.unstubAllGlobals();
  });

  it('setările invalide din panou sunt ignorate cu avertisment', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.settings, '{"availableMinStock":-3}');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(SAMPLE)));
    const s = await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false' } as Env), kv);
    expect(s.ok).toBe(true);
    expect(s.settings?.source).toBe('workflow');
    expect(s.warnings?.[0]).toMatch(/invalide/);
    vi.unstubAllGlobals();
  });

  it('verificarea de scădere bruscă folosește istoricul', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.history, JSON.stringify([{ t: 'x', ok: false }, { t: 'y', ok: true, products: 100 }]));
    vi.stubGlobal('fetch', vi.fn(async () => new Response(SAMPLE)));
    const s = await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false' } as Env), kv);
    expect(s.error).toMatch(/oprit sincronizarea/);
    expect(JSON.parse(kv.store.get(KV_KEYS.history)!)).toHaveLength(3);
    vi.unstubAllGlobals();
  });
});

describe('feed CEL: imagine mare și câmpuri noi din sursă', () => {
  const XML = `<?xml version="1.0"?><products>
<product><Product_Code><![CDATA[Product Code]]></Product_Code><Size_200_x_200><![CDATA[Size 200 x 200]]></Size_200_x_200><Stock><![CDATA[Stock]]></Stock><PRET_LISTA><![CDATA[PRET LISTA]]></PRET_LISTA><GreenTax><![CDATA[GreenTax]]></GreenTax></product>
<product><Product_Code><![CDATA[BR-1]]></Product_Code><Size_200_x_200><![CDATA[https://x.ro/products/428_LIST.jpg]]></Size_200_x_200><Stock><![CDATA[50.0000]]></Stock><PRET_LISTA><![CDATA[72.6]]></PRET_LISTA><GreenTax><![CDATA[4.24]]></GreenTax></product>
<product><Product_Code><![CDATA[BR-2]]></Product_Code><Size_200_x_200><![CDATA[]]></Size_200_x_200><Stock><![CDATA[3]]></Stock><PRET_LISTA><![CDATA[10]]></PRET_LISTA><GreenTax><![CDATA[0.00]]></GreenTax></product>
</products>`;

  it('adaugă Image_Big după miniatură și păstrează GreenTax', () => {
    const cfg = loadConfig({ SOURCE_URL: 'x', SOURCE_ITEM_PATH: 'products.product', FIELD_SKU: 'Product_Code', FIELD_STOCK: 'Stock', FIELD_PRICE: 'PRET_LISTA' } as unknown as Env);
    const r = parseFeed(XML, cfg);
    expect(r.skippedHeader).toBe(1);
    const xml = buildCelFeed(r.rawItems, r.products, {
      stockField: 'Stock', rootTag: 'products', itemTag: 'product', minStock: 10, buffer: 0, requirePrice: true,
      bigImage: { from: 'Size_200_x_200', to: 'Image_Big' },
    });
    expect(xml).toMatch(/<Size_200_x_200><!\[CDATA\[https:\/\/x\.ro\/products\/428_LIST\.jpg\]\]><\/Size_200_x_200>\n\s*<Image_Big><!\[CDATA\[https:\/\/x\.ro\/products\/428_big\.jpg\]\]><\/Image_Big>/);
    expect(xml).toContain('<GreenTax><![CDATA[4.24]]></GreenTax>');
    expect(xml).toContain('<Image_Big><![CDATA[]]></Image_Big>'); // fără miniatură => câmp gol
    expect(xml.match(/<Image_Big>/g)).toHaveLength(2);
  });

  it('bigImageUrl schimbă doar terminația _LIST', () => {
    expect(bigImageUrl('https://a/b/1_LIST.jpg')).toBe('https://a/b/1_big.jpg');
    expect(bigImageUrl('https://a/b/1_LIST.PNG')).toBe('https://a/b/1_big.PNG');
    expect(bigImageUrl('https://a/LIST/1.jpg')).toBe('https://a/LIST/1.jpg');
  });
});

describe('poze, galerie și taxa verde în lista din panou', () => {
  it('citește imaginea, numărul de poze din galerie și taxa verde', () => {
    const xml = `<products>
<product><Product_Code>Product Code</Product_Code><Size_200_x_200>Size 200 x 200</Size_200_x_200><Gallery_Images>Gallery Images</Gallery_Images><Stock>Stock</Stock><GreenTax>GreenTax</GreenTax></product>
<product><Product_Code>A</Product_Code><Size_200_x_200>https://s.ro/u/products/1_LIST.jpg</Size_200_x_200><Gallery_Images>https://s.ro/g/a.jpg#https://s.ro/g/b.jpg</Gallery_Images><Stock>5</Stock><GreenTax>4.24</GreenTax></product>
<product><Product_Code>B</Product_Code><Size_200_x_200>https://s.ro/u/products/2_LIST.jpg</Size_200_x_200><Gallery_Images></Gallery_Images><Stock>5</Stock><GreenTax>0.00</GreenTax></product>
</products>`;
    const r = parseFeed(xml, loadConfig({ SOURCE_URL: 'x', SOURCE_ITEM_PATH: 'products.product' } as unknown as Env));
    expect(r.fieldsUsed).toMatchObject({ image: 'Size_200_x_200', gallery: 'Gallery_Images', greenTax: 'GreenTax' });
    expect(r.products[0]).toMatchObject({ sku: 'A', image: 'https://s.ro/u/products/1_LIST.jpg', galleryCount: 2, greenTax: 4.24 });
    expect(r.products[1]).toMatchObject({ sku: 'B', galleryCount: 0, greenTax: 0 });

    const snap = buildSnapshot(r.products, { availableMinStock: 10, celMinStock: 10, celStockBuffer: 0, celMaxStock: 0, celBlockZeroPrice: false },
      { minStock: 10, buffer: 0, requirePrice: false }, {}, 'now');
    expect(snap.imageBase).toBe('https://s.ro/u/products/');
    expect(snap.rows[0].slice(8, 11)).toEqual(['1_LIST.jpg', 4.24, 2]);
    expect(snap.rows[1].slice(8, 11)).toEqual(['2_LIST.jpg', 0, 0]);
  });

  it('countGallery și commonPrefix', () => {
    expect(countGallery('')).toBe(0);
    expect(countGallery('https://a/1.jpg')).toBe(1);
    expect(countGallery('https://a/1.jpg#https://a/2.jpg#')).toBe(2);
    expect(commonPrefix(['https://s/p/1.jpg', 'https://s/p/22.jpg'])).toBe('https://s/p/');
    expect(commonPrefix(['https://a/1.jpg', 'http://b/2.jpg'])).toBe('');
    expect(commonPrefix([])).toBe('');
  });
});

describe('feed CEL: preț cu taxa verde inclusă', () => {
  it('calculează și rotunjește corect', () => {
    expect(priceWithGreenTax(72.6, 4.24)).toBe(76.84);
    expect(priceWithGreenTax(10.89, 0.07)).toBe(10.96);
    expect(priceWithGreenTax(0.1, 0.2)).toBe(0.3); // fără erori de virgulă mobilă
    expect(priceWithGreenTax(19.36, 0)).toBe(19.36);
    expect(priceWithGreenTax(19.36, null)).toBe(19.36);
    expect(priceWithGreenTax(0, 0.07)).toBe(0); // preț 0 rămâne 0, nu 0,07
    expect(priceWithGreenTax(null, 1)).toBe(0);
  });

  it('PRET_LISTA conține prețul cu taxa verde, fără câmp nou și fără GreenTax', () => {
    const XML = `<products>
<product><Product_Code>A</Product_Code><Stock>50</Stock><PRET_LISTA>72.6</PRET_LISTA><GreenTax>4.24</GreenTax></product>
<product><Product_Code>B</Product_Code><Stock>50</Stock><PRET_LISTA>0</PRET_LISTA><GreenTax>0.07</GreenTax></product>
<product><Product_Code>C</Product_Code><Stock>50</Stock><PRET_LISTA>12.1</PRET_LISTA><GreenTax>0.00</GreenTax></product>
</products>`;
    const cfg = loadConfig({ SOURCE_URL: 'x', SOURCE_ITEM_PATH: 'products.product', FIELD_SKU: 'Product_Code', FIELD_STOCK: 'Stock', FIELD_PRICE: 'PRET_LISTA', FIELD_GREEN_TAX: 'GreenTax' } as unknown as Env);
    const r = parseFeed(XML, cfg);
    const xml = buildCelFeed(r.rawItems, r.products, {
      stockField: 'Stock', rootTag: 'products', itemTag: 'product', minStock: 10, buffer: 0, requirePrice: true,
      priceWithTax: { after: 'PRET_LISTA', to: 'PRET_LISTA' },
      dropFields: ['GreenTax'],
    });
    expect(xml).toContain('<PRET_LISTA><![CDATA[76.84]]></PRET_LISTA>');
    expect(xml).toContain('<PRET_LISTA><![CDATA[0]]></PRET_LISTA>'); // preț 0 rămâne neschimbat
    expect(xml).toContain('<PRET_LISTA><![CDATA[12.10]]></PRET_LISTA>');
    expect(xml.match(/<PRET_LISTA>/g)).toHaveLength(3);
    expect(xml).not.toMatch(/GreenTax|PRET_FINAL|taxa|verde/i);
    // prețul din panou și regula prețului 0 folosesc în continuare prețul din sursă
    expect(r.products.map((p) => p.price)).toEqual([72.6, 0, 12.1]);
  });

  it('pune PRET_FINAL după PRET_LISTA, nu modifică prețul vechi și scoate GreenTax', () => {
    const XML = `<products>
<product><Product_Code>A</Product_Code><Stock>50</Stock><PRET_LISTA>72.6</PRET_LISTA><GreenTax>4.24</GreenTax></product>
<product><Product_Code>B</Product_Code><Stock>50</Stock><PRET_LISTA>0</PRET_LISTA><GreenTax>0.07</GreenTax></product>
</products>`;
    const cfg = loadConfig({ SOURCE_URL: 'x', SOURCE_ITEM_PATH: 'products.product', FIELD_SKU: 'Product_Code', FIELD_STOCK: 'Stock', FIELD_PRICE: 'PRET_LISTA', FIELD_GREEN_TAX: 'GreenTax' } as unknown as Env);
    const r = parseFeed(XML, cfg);
    const xml = buildCelFeed(r.rawItems, r.products, {
      stockField: 'Stock', rootTag: 'products', itemTag: 'product', minStock: 10, buffer: 0, requirePrice: true,
      priceWithTax: { after: 'PRET_LISTA', to: 'PRET_FINAL' },
      dropFields: ['GreenTax'],
    });
    expect(xml).toMatch(/<PRET_LISTA><!\[CDATA\[72\.6\]\]><\/PRET_LISTA>\n\s*<PRET_FINAL><!\[CDATA\[76\.84\]\]><\/PRET_FINAL>\n\s*<\/product>/);
    expect(xml).toContain('<PRET_FINAL><![CDATA[0.00]]></PRET_FINAL>');
    expect(xml).not.toMatch(/GreenTax|taxa|verde/i); // nimic despre taxa verde în feed-ul CEL
  });
});

describe('tag-uri repetate în același produs (Gallery_Images de două ori)', () => {
  const XML = `<products>
<product><Product_Code>Product Code</Product_Code><Gallery_Images>Gallery Images</Gallery_Images><Stock>Stock</Stock><EAN>EAN</EAN><Gallery_Images>Gallery Images</Gallery_Images></product>
<product><Product_Code>A</Product_Code><Gallery_Images><![CDATA[https://s/1.jpg#https://s/2.jpg]]></Gallery_Images><Stock>50</Stock><EAN>5949097700002</EAN><Gallery_Images><![CDATA[https://s/1.jpg#https://s/2.jpg]]></Gallery_Images></product>
<product><Product_Code>B</Product_Code><Gallery_Images><![CDATA[]]></Gallery_Images><Stock>50</Stock><EAN></EAN><Gallery_Images><![CDATA[]]></Gallery_Images></product>
</products>`;
  const cfg = loadConfig({ SOURCE_URL: 'x', SOURCE_ITEM_PATH: 'products.product', FIELD_SKU: 'Product_Code', FIELD_STOCK: 'Stock', FIELD_GALLERY: 'Gallery_Images' } as unknown as Env);

  it('numără corect galeria și scoate rândul de titluri', () => {
    const r = parseFeed(XML, cfg);
    expect(r.skippedHeader).toBe(1);
    expect(r.products.map((p) => p.galleryCount)).toEqual([2, 0]);
  });

  it('în feed-ul CEL, tag-ul repetat identic apare o singură dată', () => {
    const r = parseFeed(XML, cfg);
    const xml = buildCelFeed(r.rawItems, r.products, { stockField: 'Stock', rootTag: 'products', itemTag: 'product', minStock: 10, buffer: 0, requirePrice: false });
    expect(xml.match(/<Gallery_Images>/g)).toHaveLength(2); // câte unul la fiecare din cele 2 produse
    expect(xml).toContain('<EAN><![CDATA[5949097700002]]></EAN>');
  });

  it('copiile diferite se păstrează toate', () => {
    expect(collapseDuplicateTags({ a: ['x', 'x'], b: ['x', 'y'], c: 'z' })).toEqual({ a: 'x', b: ['x', 'y'], c: 'z' });
  });
});

describe('fișierele produsului din feed-ul site-ului (File)', () => {
  it('marchează produsele care au deja fișiere', () => {
    const xml = `<products><product><Product_Code>Product_Code</Product_Code><Stock>Stock</Stock><File>File</File></product>
<product><Product_Code>BR-A</Product_Code><Stock>5</Stock><File><![CDATA[/userfiles/x/fisa.pdf]]></File></product>
<product><Product_Code>BR-B</Product_Code><Stock>5</Stock><File><![CDATA[]]></File></product></products>`;
    const { products } = parseFeed(xml, loadConfig({ SOURCE_URL: 'https://x.ro/f.xml', FIELD_SKU: 'Product_Code', FIELD_STOCK: 'Stock', FIELD_FILE: 'File' } as unknown as Env));
    expect(products.map((p) => [p.sku, p.hasFile])).toEqual([['BR-A', true], ['BR-B', false]]);
  });
});

describe('pozele și fișierele de pe site (tab-ul „Poze site”)', () => {
  it('fișierele relative primesc adresa site-ului; separate prin #', () => {
    expect(fileUrls('/userfiles/a/prod_files/x.pdf#/userfiles/a/prod_files/y.pdf', 'https://www.site.ro')).toEqual([
      'https://www.site.ro/userfiles/a/prod_files/x.pdf',
      'https://www.site.ro/userfiles/a/prod_files/y.pdf',
    ]);
    expect(fileUrls('', 'https://www.site.ro')).toEqual([]);
    expect(fileUrls('fara-slash.pdf', 'https://www.site.ro')).toEqual([]);
  });

  it('păstrează începutul comun al linkurilor o singură dată', () => {
    const B = 'https://www.site.ro/userfiles/abc/';
    const m = buildSiteMedia([
      { sku: 'A', name: 'Prod A', stock: 1, price: 1, brand: 'Braytron', ean: '594', image: B + 'products/1_LIST.jpg', gallery: [B + 'gallery/1_2.jpg'], files: [B + 'prod_files/a.pdf'], extra: {} },
      { sku: 'B', name: 'Prod B', stock: 1, price: 1, image: B + 'products/2_LIST.jpg', extra: {} },
    ]);
    expect(m.base).toBe(B);
    expect(m.rows).toEqual([
      ['A', 'Prod A', 'Braytron', '594', 'products/1_LIST.jpg', ['gallery/1_2.jpg'], ['prod_files/a.pdf']],
      ['B', 'Prod B', '', '', 'products/2_LIST.jpg', [], []],
    ]);
  });
});

describe('runSync: feed cu date tehnice', () => {
  const BAPP = `<response><products><product><code>0012</code><code_ean>1</code_ean><photos><photo><url>https://cdn.x/a.webp</url><order>1</order></photo></photos>
<sections><section><categories><category><attributes><attribute><slug>body_color</slug><title>Culoarea corpului</title><value>White</value></attribute></attributes></category></categories></section></sections></product></products></response>`;

  it('generează /date-tehnice.xml doar pentru codurile salvate, cu maparea salvată', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify(['0012', 'LIPSA']));
    kv.store.set(KV_KEYS.bappProductCategories, JSON.stringify({ '0012': 'Categoria mea' }));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    const s = await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '' } as Env), kv);
    expect(s.ok).toBe(true);
    expect(s.techFeed).toMatchObject({ codes: 2, products: 1, missing: 1 });
    const xml = kv.store.get(KV_KEYS.techFeed)!;
    expect(xml).toContain('<Product_Code><![CDATA[ProductCode]]></Product_Code>'); // rândul de titluri
    expect(xml).toContain('<Product_Code><![CDATA[BR-0012]]></Product_Code>'); // produs nou: prefixul BR- din Mapare
    expect(xml).toContain('<Culoarea_corpului_P39493><![CDATA[Alb]]></Culoarea_corpului_P39493>');
    expect(xml).toContain('<Category><![CDATA[Categoria mea]]></Category>'); // categoria aleasă pe produs
    expect(s.warnings?.join(' ')).toMatch(/1 coduri negăsite/);
    vi.unstubAllGlobals();
  });

  it('așteaptă lista salvată acum în panou când KV încă întoarce lista veche', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify([])); // lista veche, goală
    let reads = 0;
    const origGet = kv.get.bind(kv);
    kv.get = async (key: string) => {
      if (key === KV_KEYS.bappFeedCodes && ++reads === 3) kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify({ savedAt: 500, codes: ['0012'] }));
      return origGet(key);
    };
    const sleeps: number[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    const env = { ...baseEnv, CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '', EXPECT_FEED_CODES_SAVED_AT: '500' };
    const s = await runSync(loadConfig(env as Env), kv, new Date(), { sleep: async (ms) => void sleeps.push(ms), feedCodesRetryMs: 1 });
    expect(sleeps).toHaveLength(2);
    expect(s.techFeed).toMatchObject({ codes: 1, products: 1 });
    expect(kv.store.get(KV_KEYS.techFeed)).toContain('0012');
    vi.unstubAllGlobals();
  });

  it('folosește lista primită direct de la panou, chiar dacă KV încă are lista veche', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify([]));
    const input = await encodeCodesInput({ savedAt: 900, codes: ['0012'], categories: { '0012': 'Din panou' } });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    const env = { ...baseEnv, CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '', FEED_CODES_INPUT: input!, EXPECT_FEED_CODES_SAVED_AT: '900' };
    const s = await runSync(loadConfig(env as Env), kv, new Date(), { sleep: async () => { throw new Error('nu trebuie să aștepte'); } });
    expect(s.techFeed).toMatchObject({ from: 'panou', codes: 1, products: 1 });
    expect(kv.store.get(KV_KEYS.techFeed)).toContain('<Category><![CDATA[Din panou]]></Category>');
    expect(JSON.parse(kv.store.get(KV_KEYS.bappFeedCodes)!)).toEqual({ savedAt: 900, codes: ['0012'], added: {} }); // KV primește lista
    vi.unstubAllGlobals();
  });

  it('avertizează dacă lista nouă nu ajunge deloc', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify({ savedAt: 100, codes: [] }));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    const env = { ...baseEnv, CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '', EXPECT_FEED_CODES_SAVED_AT: '500' };
    const s = await runSync(loadConfig(env as Env), kv, new Date(), { sleep: async () => {}, feedCodesRetries: 3 });
    expect(s.warnings?.join(' ')).toMatch(/nu a ajuns încă/);
    vi.unstubAllGlobals();
  });

  it('folosește ultimele date bune din KV dacă feed-ul producătorului nu răspunde', async () => {
    const kv = new MemKV();
    kv.store.set(KV_KEYS.bappFeedCodes, JSON.stringify(['0012']));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url.includes('bapp') ? BAPP : SAMPLE)));
    await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '' } as Env), kv);
    kv.store.delete(KV_KEYS.techFeed);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('bapp') ? new Response('eroare', { status: 500 }) : new Response(SAMPLE))));
    const s = await runSync(loadConfig({ ...baseEnv, CEL_ENABLED: 'false', BAPP_FEED_URL: 'https://bapp.ro/f', BAPP_CODE_PREFIX: '' } as Env), kv);
    expect(s.bapp?.error).toMatch(/HTTP 500/);
    expect(s.techFeed).toMatchObject({ products: 1 });
    expect(kv.store.get(KV_KEYS.techFeed)).toContain('0012');
    vi.unstubAllGlobals();
  });
});
