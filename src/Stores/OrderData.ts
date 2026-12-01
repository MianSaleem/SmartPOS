import { writable } from 'svelte/store';

export const _order_event = writable(null);
export const _order_open_event = writable(null);
export const _order_change_event = writable(null);
export const _order_customer_event = writable(null);
export const _order_data = writable({ orders: [], oId: null, open: false, showOrder: false, showSearch: false, miniSidebar: false });
