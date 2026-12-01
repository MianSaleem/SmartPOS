import { get, writable } from 'svelte/store';

export { get };
export const _page = writable({});
export const _state = writable([]);
export const _last_sale = writable(null);
export const _app_printers = writable([]);
export const _cash_drawer = writable(false);
export const _win = writable({ is_focused: true });
export const _showingDropdown = writable({ showing: false, sp: 0 });
