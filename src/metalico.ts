/**
 * Produsele Metalico (jgheaburi de cabluri și accesorii), extrase din catalogul și fișa generală PDF
 * ale producătorului (data/metalico.json, fără prețuri). Intră în /date-tehnice.xml, lângă produsele
 * Braytron, doar dacă sunt pornite din tab-ul „Feed Metalico”.
 */
import data from '../data/metalico.json';

export interface MetalicoProduct {
  /** codul producătorului, ex. „FPK 405 06 PG” */
  c: string;
  /** denumirea în română */
  n: string;
  /** familia, ex. „Jgheaburi de cabluri” */
  f: string;
  /** tipul produsului */
  t: string;
  /** caracteristicile cu valoare (eticheta din fișa generală -> valoare) */
  v: Record<string, string>;
  /** pozele (fișiere din public/poze/metalico), prima e cea principală; lipsește dacă nu avem poze */
  p?: string[];
}

/**
 * Adresa pozelor în feed: pe workers.dev, ca Teamshare să le descarce direct (găzduirea din fața
 * domeniului propriu are o protecție anti-bot care poate răspunde cu o pagină HTML).
 */
export const METALICO_PHOTO_BASE = 'https://feed-produse.catalincherciu90.workers.dev/poze/metalico/';

export const METALICO: { source: string; fields: string[]; products: MetalicoProduct[] } = data as typeof METALICO;

export interface MetalicoSettings {
  savedAt: number;
  /** produsele Metalico intră în /date-tehnice.xml */
  enabled: boolean;
  /** prefixul codului tău, ex. „MT-” -> MT-FPK 405 06 PG; gol = codul producătorului */
  prefix: string;
  /** codurile Metalico scoase din feed */
  excluded: string[];
  /** familie -> categoria de pe site */
  categories: Record<string, string>;
}

export const DEFAULT_METALICO_PREFIX = 'MT-';

export function defaultMetalicoSettings(): MetalicoSettings {
  // Oprit până îl pornești din panou: altfel la primul import Teamshare ar apărea pe site
  // 1.600 de produse fără categorie și fără preț.
  return { savedAt: 0, enabled: false, prefix: DEFAULT_METALICO_PREFIX, excluded: [], categories: {} };
}

/** Codul din feed: prefix + codul producătorului, cu spațiile lui (FPK 405 06 PG -> MT-FPK 405 06 PG). */
export function metalicoCode(prefix: string, code: string): string {
  return prefix + code.trim().replace(/\s+/g, ' ');
}

const KNOWN_CODES = new Set(METALICO.products.map((p) => p.c));
const KNOWN_FAMILIES = new Set(METALICO.products.map((p) => p.f));

/** Validează setările primite din panou. */
export function validateMetalicoSettings(raw: unknown): Omit<MetalicoSettings, 'savedAt'> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error('Setări Metalico invalide');
  const r = raw as Record<string, unknown>;
  if (typeof r.enabled !== 'boolean') throw new Error('enabled trebuie să fie true sau false');
  const prefix = r.prefix === undefined ? DEFAULT_METALICO_PREFIX : r.prefix;
  if (typeof prefix !== 'string' || !/^[A-Za-z0-9-]{0,10}$/.test(prefix)) {
    throw new Error('Prefixul poate avea cel mult 10 litere, cifre sau „-”');
  }
  const exIn = r.excluded ?? [];
  if (!Array.isArray(exIn)) throw new Error('excluded trebuie să fie o listă');
  const excluded: string[] = [];
  for (const c of exIn) {
    if (typeof c !== 'string' || !KNOWN_CODES.has(c)) throw new Error(`Cod Metalico necunoscut: ${String(c).slice(0, 40)}`);
    if (excluded.indexOf(c) < 0) excluded.push(c);
  }
  const catIn = r.categories ?? {};
  if (typeof catIn !== 'object' || catIn === null || Array.isArray(catIn)) throw new Error('categories trebuie să fie un obiect');
  const categories: Record<string, string> = {};
  for (const [fam, v] of Object.entries(catIn as Record<string, unknown>)) {
    if (!KNOWN_FAMILIES.has(fam)) throw new Error(`Familie necunoscută: ${fam.slice(0, 40)}`);
    if (typeof v !== 'string') throw new Error(`Categoria pentru „${fam}” trebuie să fie text`);
    const cat = v.trim();
    if (cat.length > 200) throw new Error(`Categorie prea lungă la „${fam}”`);
    if (cat) categories[fam] = cat;
  }
  return { enabled: r.enabled, prefix, excluded, categories };
}

export function readMetalicoSettings(raw: string | null | undefined): MetalicoSettings {
  const def = defaultMetalicoSettings();
  if (!raw) return def;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const ok = validateMetalicoSettings(v);
    return { ...ok, savedAt: typeof v.savedAt === 'number' ? v.savedAt : 0 };
  } catch {
    return def;
  }
}

/**
 * Câmpul din fișa generală -> coloana din șablonul Teamshare și unitatea adăugată la valoare.
 * Caracteristicile fără coloană potrivită (rază, gaură, cuplu, cota a) apar doar în descriere.
 */
export const METALICO_COLUMNS: Record<string, { column: string; unit?: string }> = {
  'Înălțime laterală': { column: 'Inaltime - P39735' },
  'Material / finisaj': { column: 'Finisaj - P39733' },
  'Grosime (mm)': { column: 'Grosime metal: - P39447', unit: ' mm' },
  'Lățime (mm)': { column: 'Latime - P39736', unit: ' mm' },
  'Lungime (mm)': { column: 'Lungime - P39802', unit: ' mm' },
  'Diametru (mm)': { column: 'Diametru - P39740', unit: ' mm' },
  'Dimensiune (mm)': { column: 'Dimensiune: - P39442', unit: ' mm' },
  'Secțiune conductor (mm²)': { column: 'Sectiune conductor - P39813', unit: ' mm²' },
  'Greutate (kg)': { column: 'Greutate netă - P39450', unit: ' kg' },
  'Buc./ambalaj': { column: 'Bucăți pe cutie (PCS/CTN) - P39399', unit: ' buc' },
};

/** Eticheta din descriere: „Lățime (mm)” -> „Lățime”, iar unitatea trece după valoare. */
function describe(label: string, value: string): string {
  const m = /^(.*?)\s*\(([^)]+)\)$/.exec(label);
  if (label === 'Buc./ambalaj') return `Bucăți în ambalaj: ${value}`;
  if (label === 'Înălțime laterală') return `Înălțime laterală: ${value.replace(/^H/, '')} mm`;
  return m ? `${m[1]}: ${value} ${m[2]}` : `${label}: ${value}`;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export interface MetalicoRow {
  code: string;
  supplierCode: string;
  family: string;
  category: string;
  cells: Record<string, string>;
}

/** Rândurile Metalico pentru /date-tehnice.xml (gol dacă feed-ul Metalico e oprit). */
export function buildMetalicoRows(settings: MetalicoSettings, products: MetalicoProduct[] = METALICO.products): MetalicoRow[] {
  if (!settings.enabled) return [];
  const excluded = new Set(settings.excluded);
  const out: MetalicoRow[] = [];
  for (const p of products) {
    if (excluded.has(p.c)) continue;
    const code = metalicoCode(settings.prefix, p.c);
    const cells: Record<string, string> = {
      ProductCode: code,
      ProductName: p.n,
      BrandName: 'Metalico',
      'Cod Furnizor: - P39324': p.c,
      'Tip produs - P39718': p.t,
    };
    const items: string[] = [];
    for (const [label, value] of Object.entries(p.v)) {
      items.push(describe(label, value));
      const col = METALICO_COLUMNS[label];
      if (col) cells[col.column] = value + (col.unit ?? '');
    }
    if (p.p?.length) {
      cells['ProductImage - P39360'] = METALICO_PHOTO_BASE + p.p[0];
      if (p.p.length > 1) cells['AddImages - P39379'] = p.p.slice(1).map((f) => METALICO_PHOTO_BASE + f).join('#');
    }
    const kg = p.v['Greutate (kg)'];
    if (kg) cells.Weight = kg.replace(',', '.');
    cells.Description =
      `<p>${esc(p.n)}</p><ul>` + items.map((i) => `<li>${esc(i)}</li>`).join('') + `<li>Cod producător: ${esc(p.c)}</li></ul>`;
    const category = settings.categories[p.f] ?? '';
    if (category) cells.Category = category;
    out.push({ code, supplierCode: p.c, family: p.f, category, cells });
  }
  return out;
}

/**
 * Pune rândurile Metalico în tabelul de import (primul rând = antet). Coloanele noi se adaugă
 * în ordinea din șablonul Teamshare; produsele existente primesc celule goale pe ele.
 */
export function appendRows(table: string[][] | null, extra: Record<string, string>[], columnOrder: readonly string[]): string[][] {
  const header = table?.[0] ? table[0].slice() : ['ProductCode'];
  const have = new Set(header);
  const used = new Set<string>();
  for (const r of extra) for (const k of Object.keys(r)) if (r[k]) used.add(k);
  for (const col of columnOrder) if (used.has(col) && !have.has(col)) { header.push(col); have.add(col); }
  for (const col of used) if (!have.has(col)) { header.push(col); have.add(col); }
  const rows = [header];
  for (const r of table?.slice(1) ?? []) rows.push(header.map((_, i) => r[i] ?? ''));
  for (const r of extra) rows.push(header.map((h) => r[h] ?? ''));
  return rows;
}
