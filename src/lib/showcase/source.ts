import { isValidUid, SHOWCASE_ERROR_CODES, type ShowcaseFailure, type ShowcaseResponse } from '../../../shared/showcase-types.ts';
import { fetchShowcase } from '../../../worker/showcase.ts';
import { isNativeApp } from '../native';
import { nativeFetch } from '../nativeRelay';
import { parseShowcase } from './parse';
import type { ShowcaseProfile } from './types';

export type LookupResult = { ok: true; profile: ShowcaseProfile } | ShowcaseFailure;

const RELAY_TIMEOUT_MS = 25_000;

const failure = (code: ShowcaseFailure['code'], message: string): ShowcaseFailure => ({ ok: false, code, message });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The website cannot reach Enka.Network from the browser, so it asks this site's relay to do it. */
async function askRelay(uid: string, fetchImpl: typeof fetch): Promise<ShowcaseResponse> {
  let body: unknown;
  try {
    const response = await fetchImpl('/api/showcase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid }),
      signal: AbortSignal.timeout(RELAY_TIMEOUT_MS),
    });
    body = await response.json();
  } catch {
    return failure('UNREACHABLE', 'Could not reach the showcase service. Check your connection and try again.');
  }

  if (!isRecord(body) || typeof body.ok !== 'boolean') {
    return failure('UPSTREAM_ERROR', 'The showcase service sent an answer that could not be read.');
  }
  if (!body.ok) {
    const code = SHOWCASE_ERROR_CODES.find((known) => known === body.code) ?? 'UPSTREAM_ERROR';
    const message = typeof body.message === 'string' ? body.message : 'The showcase could not be loaded.';
    return failure(code, message);
  }
  const data = body.data;
  if (!isRecord(data) || typeof data.uid !== 'string' || typeof data.ttl !== 'number' || !isRecord(data.playerInfo) || !Array.isArray(data.avatarInfoList)) {
    return failure('UPSTREAM_ERROR', 'The showcase service sent an answer that could not be read.');
  }
  return body as unknown as ShowcaseResponse;
}

/**
 * Looks one player's Character Showcase up. Inside the Android app the phone asks Enka.Network itself, so no
 * server is involved; on the website this site's small relay does it. Only the UID is sent, and only when asked.
 */
export async function lookupShowcase(uid: string, relayFetch: typeof fetch = fetch): Promise<LookupResult> {
  if (!isValidUid(uid)) return failure('BAD_REQUEST', 'A UID is nine or ten digits.');
  const response = isNativeApp ? await fetchShowcase(uid, nativeFetch) : await askRelay(uid, relayFetch);
  if (!response.ok) return response;
  return { ok: true, profile: parseShowcase(response.data) };
}
