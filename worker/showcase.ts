import {
  isValidUid,
  type ShowcaseErrorCode,
  type ShowcaseFailure,
  type ShowcaseResponse,
} from '../shared/showcase-types.ts';

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const ENKA_ORIGIN = 'https://enka.network';
/** Enka.Network asks every app to identify itself, and turns away requests that do not. */
const USER_AGENT = 'ProjectStuzha (+https://stuzha.gg)';
const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_ANSWER_CHARS = 2_000_000;
const MAX_BODY_CHARS = 1024;
const DEFAULT_TTL_SECONDS = 60;
const MAX_TTL_SECONDS = 3_600;

const failure = (code: ShowcaseErrorCode, message: string): ShowcaseFailure => ({ ok: false, code, message });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readTtl(value: unknown): number {
  const seconds = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(seconds)) return DEFAULT_TTL_SECONDS;
  // Enka's own number says when it will look again. Never trust it to be tiny or huge.
  return Math.min(MAX_TTL_SECONDS, Math.max(DEFAULT_TTL_SECONDS / 2, Math.round(seconds)));
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function interpret(uid: string, status: number, text: string): ShowcaseResponse {
  const body = parseJson(text);
  const code = isRecord(body) && typeof body.code === 'string' ? body.code : '';

  if (status === 200) {
    if (!isRecord(body) || !isRecord(body.playerInfo)) {
      return failure('UPSTREAM_ERROR', 'Enka.Network sent an answer that could not be read.');
    }
    return {
      ok: true,
      data: {
        uid,
        ttl: readTtl(body.ttl),
        profileUnavailable: body.profileUnavailable === true,
        playerInfo: body.playerInfo,
        // Without character details the list is missing or empty. That is a normal answer, not an error.
        avatarInfoList: Array.isArray(body.avatarInfoList) ? body.avatarInfoList.filter(isRecord) : [],
      },
    };
  }
  if (status === 400) return failure('WRONG_UID', 'That is not a valid Genshin Impact UID.');
  if (status === 404) {
    return code === 'profile_unavailable'
      ? failure('PROFILE_UNAVAILABLE', 'The game has no profile to show for this UID.')
      : failure('NOT_FOUND', 'No player with that UID was found.');
  }
  if (status === 424) return failure('MAINTENANCE', 'The game is under maintenance, so showcases cannot be read right now.');
  if (status === 429) return failure('RATE_LIMITED', 'Enka.Network asked us to slow down.');
  if (status === 403) return failure('UPSTREAM_ERROR', 'Enka.Network refused the request.');
  return failure('UPSTREAM_ERROR', `Enka.Network answered with HTTP ${status}.`);
}

/**
 * Asks Enka.Network for one player's Character Showcase. Used by the website's relay and, with the phone's own
 * network call in place of `fetch`, by the Android app. Only the UID is ever sent.
 */
export async function fetchShowcase(uid: string, fetchImpl: FetchLike = fetch): Promise<ShowcaseResponse> {
  if (!isValidUid(uid)) return failure('BAD_REQUEST', 'A UID is nine or ten digits.');

  let response: Response;
  try {
    response = await fetchImpl(`${ENKA_ORIGIN}/api/uid/${uid}`, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      // Cloudflare Workers reject redirect: 'error', so redirects are never followed ("manual").
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return failure('UNREACHABLE', 'Could not reach Enka.Network. Try again in a moment.');
  }
  if (response.status >= 300 && response.status < 400) {
    return failure('UPSTREAM_ERROR', 'Enka.Network redirected the request, which is not expected. Try again later.');
  }

  let text: string;
  try {
    text = await response.text();
  } catch {
    return failure('UNREACHABLE', 'The answer from Enka.Network was cut off. Try again in a moment.');
  }
  if (text.length > MAX_ANSWER_CHARS) return failure('UPSTREAM_ERROR', 'Enka.Network sent an unexpectedly large answer.');
  return interpret(uid, response.status, text);
}

const STATUS_BY_CODE: Record<ShowcaseErrorCode, number> = {
  BAD_REQUEST: 400,
  WRONG_UID: 400,
  NOT_FOUND: 404,
  PROFILE_UNAVAILABLE: 404,
  MAINTENANCE: 503,
  RATE_LIMITED: 429,
  UPSTREAM_ERROR: 502,
  UNREACHABLE: 502,
};

function json(body: ShowcaseResponse, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    },
  });
}

/**
 * HTTP handler for POST /api/showcase. The UID travels in the request body, so it is not part of any logged
 * address, and nothing is stored. No CORS headers are sent, so only this site can read the answers.
 */
export async function handleShowcaseRequest(request: Request, fetchImpl: FetchLike = fetch): Promise<Response> {
  if (request.method !== 'POST') {
    return json(failure('BAD_REQUEST', 'Use POST.'), 405, { Allow: 'POST' });
  }

  // Browsers label cross-site requests; refuse them so other sites cannot borrow this relay.
  const site = request.headers.get('Sec-Fetch-Site');
  if (site && site !== 'same-origin' && site !== 'none') {
    return json(failure('BAD_REQUEST', 'Cross-site requests are not allowed.'), 403);
  }

  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) return json(failure('BAD_REQUEST', 'Request is too large.'), 413);

  const payload = parseJson(text);
  if (!isRecord(payload) || typeof payload.uid !== 'string') {
    return json(failure('BAD_REQUEST', 'Send a JSON object with a "uid".'), 400);
  }

  const result = await fetchShowcase(payload.uid, fetchImpl);
  return json(result, result.ok ? 200 : STATUS_BY_CODE[result.code]);
}
