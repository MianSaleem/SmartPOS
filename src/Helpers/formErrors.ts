import { tick } from 'svelte';
import { get } from 'svelte/store';

import { _ } from '@app/i18n';
import { notifications } from '@stores/Notifications';

/**
 * Shows a notification for validation errors that no <FormError> on screen displays (e.g. a stored
 * record with a bad `created_at` or a missing boolean). Without it, the form refuses to save and
 * the user sees nothing happen.
 */
export async function notifyUnshownErrors(errors: Record<string, any> | null | undefined) {
  const keys = Object.keys(errors || {});
  if (!keys.length) return;

  await tick(); // let the FormError components render first
  const shown = new Set(Array.from(document.querySelectorAll('[data-form-error]')).map(el => el.getAttribute('data-form-error')));
  const unshown = keys.filter(k => !shown.has(k));
  if (!unshown.length) return;

  const t = get(_);
  const fields = unshown.map(k => (k && k !== 'undefined' ? k.replace(/_/g, ' ') : t('Unknown'))).join(', ');
  notifications.error(t('Error!'), t('Unable to save, please check') + ': ' + fields);
}
