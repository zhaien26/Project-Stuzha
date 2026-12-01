import type { RelayRequest, RelayResponse } from '../../shared/relay-types.ts';
import { fetchWishPage } from '../../worker/relay.ts';
import { WishbookNative } from './native';

/**
 * A fetch that runs on the phone itself. Inside the app there is no website or relay in between:
 * the wish link goes from the phone straight to HoYoverse. The native side only allows HoYoverse's
 * wish history address and never follows redirects.
 */
export async function nativeFetch(url: string): Promise<Response> {
  const { status, body } = await WishbookNative.httpGet({ url });
  const emptyBody = status === 204 || status === 205 || status === 304;
  return new Response(emptyBody ? null : body, { status });
}

/** Same job as the website's relay, using the same validation and error handling, minus the server. */
export function nativeCallRelay(request: RelayRequest): Promise<RelayResponse> {
  return fetchWishPage(request, nativeFetch);
}
