<script>
import { _ } from '@app/i18n';
import { format_date } from '@helpers/helpers';

export const x = undefined;
export const y = undefined;
export let date;
export let value;
export let unit = { single: '', plural: '' };
</script>

<div
  class="max-w-64 absolute z-20 inline-block py-1 px-2 whitespace-nowrap text-sm text-dark-800 dark:text-dark-200 bg-dark-100 dark:bg-dark-700 rounded-sm text-center -translate-x-1/2 -translate-y-2 left-1/2 bottom-full">
  <div>
    {format_date(date)}
    <div>{$_('{{unit}} of', { unit: unit.plural })} <strong>{value}</strong></div>
  </div>
</div>
