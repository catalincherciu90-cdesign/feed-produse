/** Inputurile trimise workflow-ului de sincronizare (folosite de panou și de sincronizarea automată). */
import type { SavedFeedCodes } from './bapp';
import { encodeCodesInput } from './codesInput';
import { KV_KEYS } from './kv';
import { readMetalicoSettings, type MetalicoSettings } from './metalico';

/**
 * Inputurile workflow-ului: lista, categoriile alese și setările Metalico, comprimate. Dacă nu încap,
 * doar lista și setările Metalico (atunci sincronizarea citește categoriile din KV), iar dacă nici ele
 * nu încap, doar momentul salvării.
 * Trimitem toate categoriile: cheia lor e codul din feed (ex. BR-BD60-03280), care poate diferi de
 * codul scris în listă (BD60-03280), deci o filtrare după listă le-ar pierde.
 * Fără listă salvată trimitem doar setările Metalico (savedAt 0: lista din KV rămâne neatinsă).
 */
export async function syncInputs(
  kv: KVNamespace,
  saved: SavedFeedCodes | null,
  metalicoNow?: MetalicoSettings,
): Promise<Record<string, string>> {
  const [rawCats, rawMet] = await Promise.all([
    kv.get(KV_KEYS.bappProductCategories),
    metalicoNow ? Promise.resolve(null) : kv.get(KV_KEYS.metalico),
  ]);
  const categories = rawCats ? (JSON.parse(rawCats) as Record<string, string>) : {};
  const metalico = metalicoNow ?? readMetalicoSettings(rawMet);
  const base = saved ?? { savedAt: 0, codes: [] };
  const inputs: Record<string, string> = {};
  if (saved) inputs.feed_codes_saved_at = String(saved.savedAt);
  const encoded =
    (await encodeCodesInput({ ...base, categories, metalico })) ?? (await encodeCodesInput({ ...base, metalico }));
  if (encoded) inputs.feed_codes = encoded;
  return inputs;
}
