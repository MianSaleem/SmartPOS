import { derived, writable } from 'svelte/store';

const TIMEOUT = 3000;

function createNotificationStore(timeout: Number) {
  const _notifications = writable([]);

  function send(title: string, body: string = null, type: string = 'default', timeout: Number) {
    _notifications.update(state => {
      return [...state, { id: id(), type, title, body, timeout }];
    });
  }

  function hide(id: any) {
    _notifications.update(state => {
      return state.filter(n => n.id != id);
    });
  }

  const notifications = derived(_notifications, ($_notifications, set) => {
    set($_notifications);
    if ($_notifications.length > 0) {
      const timer = setTimeout(() => {
        _notifications.update(state => {
          state.shift();
          return state;
        });
      }, $_notifications[0].timeout);
      return () => {
        clearTimeout(timer);
      };
    }
  });
  const { subscribe } = notifications;

  return {
    hide,
    send,
    subscribe,
    info: (title: any, body = null, timeout = TIMEOUT) => send(title, body, 'info', timeout),
    error: (title: any, body = null, timeout = TIMEOUT * 2) => send(title, body, 'error', timeout),
    default: (title: any, body = null, timeout = TIMEOUT) => send(title, body, 'default', timeout),
    success: (title: any, body = null, timeout = TIMEOUT) => send(title, body, 'success', timeout),
    warning: (title: any, body = null, timeout = TIMEOUT) => send(title, body, 'warning', timeout),
  };
}

function id() {
  return '_' + Math.random().toString(36).substr(2, 9);
}

export const notifications = createNotificationStore(TIMEOUT);
