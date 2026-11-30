import { assetUrl, fontById, type FontDefinition } from './fonts.ts';
import { fontStretch, licenseUrl, publishedFamily, webFontSpec } from './font-spec.ts';
import sample from './pairing-sample.json' with { type: 'json' };

export const pairingRoles = ['heading', 'body'] as const;
export type PairingRole = typeof pairingRoles[number];
export const pairingTextLimits = { heading: 80, body: 400 };
export interface PairingChoice { font: FontDefinition; weight: number; text: string }
export type Pairing = Record<PairingRole, PairingChoice>;

export const pairingSpecVersion = 1;
export const pairingFragment = '#pairing?';
export const maxShareUrlLength = 2000;
export const maxShareFileSize = 16 * 1024;

function fontSpec({ font, weight, text }: PairingChoice, includeText: boolean) {
  const siteUrl = new URL(assetUrl(''), location.href).href;
  const stretch = fontStretch(font);
  return {
    fontId: font.id,
    name: font.name,
    fontFamily: publishedFamily(font),
    fontWeight: weight,
    ...(stretch ? { fontStretch: stretch } : {}),
    sourceUrl: font.sourceUrl,
    downloadUrl: font.downloadUrl,
    license: font.license,
    licenseUrl: licenseUrl(font, siteUrl),
    webFont: webFontSpec(font, weight),
    ...(includeText ? { text } : {}),
  };
}

export function pairingSpec(pairing: Pairing, includeText: boolean) {
  return JSON.stringify({
    version: pairingSpecVersion,
    heading: fontSpec(pairing.heading, includeText),
    body: fontSpec(pairing.body, includeText),
  }, null, 2);
}

export function pairingUrl(pairing: Pairing, includeText: boolean) {
  const url = new URL(assetUrl(''), location.href);
  const params = new URLSearchParams({ v: String(pairingSpecVersion) });
  for (const role of pairingRoles) {
    const choice = pairing[role];
    params.set(role, choice.font.id);
    params.set(role + 'Weight', String(choice.weight));
    if (includeText) params.set(role + 'Text', choice.text);
  }
  url.hash = pairingFragment + params;
  return url.href;
}

function readChoice(value: unknown, role: PairingRole): PairingChoice {
  if (!value || typeof value !== 'object') throw new Error();
  const { fontId, fontWeight, text } = value as Record<string, unknown>;
  const font = typeof fontId === 'string' ? fontById.get(fontId) : undefined;
  if (!font || typeof fontWeight !== 'number' || !font.weights.includes(fontWeight)) throw new Error();
  if (text !== undefined && (typeof text !== 'string' || text.length > pairingTextLimits[role]
    || (role === 'heading' && /[\r\n]/.test(text)))) throw new Error();
  return { font, weight: fontWeight, text: text ?? sample[role] };
}

export function readPairingSpec(value: unknown): Pairing {
  if (!value || typeof value !== 'object') throw new Error();
  const spec = value as Record<string, unknown>;
  if (spec.version !== pairingSpecVersion) throw new Error();
  return { heading: readChoice(spec.heading, 'heading'), body: readChoice(spec.body, 'body') };
}

export function readPairingUrl(hash: string): Pairing | undefined {
  if (!hash.startsWith(pairingFragment)) return;
  if (hash.length > maxShareUrlLength) throw new Error();
  const params = new URLSearchParams(hash.slice(pairingFragment.length));
  const choice = (role: PairingRole) => ({
    fontId: params.get(role),
    fontWeight: Number(params.get(role + 'Weight')),
    text: params.get(role + 'Text') ?? undefined,
  });
  return readPairingSpec({ version: Number(params.get('v')), heading: choice('heading'), body: choice('body') });
}
