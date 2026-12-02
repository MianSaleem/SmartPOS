// svelte-spa-router v5 exposes the current route as a runes-based `router` object instead of
// the `location` / `querystring` stores of earlier versions. These adapters keep the store API
// (`$location`, `$querystring`) working in the app's components.
import { router } from 'svelte-spa-router';
import { toStore } from 'svelte/store';

export { link, pop, push, replace } from 'svelte-spa-router';

export const location = toStore(() => router.location);
export const querystring = toStore(() => router.querystring);
