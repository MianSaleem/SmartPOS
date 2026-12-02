import { writable } from 'svelte/store';

const TIMEOUT = 3000;
// When hover ends, toasts that were about to expire stay at least this long so they don't all vanish at once.
const MIN_RESUME = 1000;

export type Notification = { id: string; type: string; title: string; body: string | null; timeout: number };

function createNotificationStore(defaultTimeout: number) {
  const { subscribe, update } = writable<Notification[]>([]);
  // Each toast has its own timer, so a new toast doesn't restart the others; all are paused while the stack is hovered.
  const timers = new Map<string, { handle: ReturnType<typeof setTimeout> | null; remaining: number; started: number }>();
  let paused = false;

  function start(id: string) {
    const t = timers.get(id);
    if (!t) return;
    t.started = Date.now();
    t.handle = setTimeout(() => hide(id), t.remaining);
  }

  function send(title: string, body: string | null = null, type = 'default', timeout: number = defaultTimeout) {
    const n: Notification = { id: id(), type, title, body, timeout: Number(timeout) };
    update(state => [...state, n]);
    timers.set(n.id, { handle: null, remaining: n.timeout, started: 0 });
    if (!paused) start(n.id);
  }

  function hide(id: string) {
    const t = timers.get(id);
    if (t?.handle) clearTimeout(t.handle);
    timers.delete(id);
    update(state => state.filter(n => n.id != id));
    // Closing the last toast removes the stack before mouseleave can fire, so un-pause here.
    if (!timers.size) paused = false;
  }

  function pause() {
    if (paused) return;
    paused = true;
    const now = Date.now();
    timers.forEach(t => {
      if (t.handle) {
        clearTimeout(t.handle);
        t.handle = null;
        t.remaining -= now - t.started;
      }
    });
  }

  function resume() {
    if (!paused) return;
    paused = false;
    timers.forEach((t, id) => {
      t.remaining = Math.max(t.remaining, MIN_RESUME);
      start(id);
    });
  }

  return {
    hide,
    send,
    pause,
    resume,
    subscribe,
    info: (title: any, body = null, timeout = defaultTimeout) => send(title, body, 'info', timeout),
    error: (title: any, body = null, timeout = defaultTimeout * 2) => send(title, body, 'error', timeout),
    default: (title: any, body = null, timeout = defaultTimeout) => send(title, body, 'default', timeout),
    success: (title: any, body = null, timeout = defaultTimeout) => send(title, body, 'success', timeout),
    warning: (title: any, body = null, timeout = defaultTimeout) => send(title, body, 'warning', timeout),
  };
}

function id() {
  return '_' + Math.random().toString(36).substr(2, 9);
}

export const notifications = createNotificationStore(TIMEOUT);
