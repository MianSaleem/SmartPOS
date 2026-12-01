<script lang="ts">
import { _ } from '@app/i18n';
import { createEventDispatcher } from 'svelte';

import { _app_settings } from '@stores/AppData';

export let page;
export let total;
const dispatch = createEventDispatcher();
const change = p => dispatch('change', p);
const per_page = $_app_settings.rows_per_page || 10;

$: page = page;

function previousPage() {
  change(page - 1);
}

function nextPage() {
  change(page + 1);
}
</script>

<!-- {#if total > 10} -->
<nav
  class="pagination absolute w-full bottom-0 bg-dark-50 dark:bg-dark-900 print:dark:bg-white px-4 py-2 flex items-center justify-between border-t border-dark-200 dark:border-dark-700 print:border-0 print:dark:border-0 sm:px-6 print:static print:dark:static"
  aria-label="Pagination">
  <div>
    <p class="text-sm text-dark-700 dark:text-dark-400">
      {$_('pagination_result', {
        total,
        to: Math.ceil(page * per_page) < total ? Math.ceil(page * per_page) : total,
        from: Math.ceil(page * per_page) - per_page + 1 < total ? Math.ceil(page * per_page) - per_page + 1 : total > 0 ? 1 : 0,
      })}
    </p>
  </div>
  <div class="flex-1 flex justify-end print:hidden print:dark:hidden">
    <button
      type="button"
      disabled="{page == 1}"
      on:click="{previousPage}"
      class="flex items-center py-1 px-2 text-dark-700 dark:text-dark-300 bg-dark-100 dark:bg-dark-800 print:dark:bg-white rounded-sm text-sm {page ==
      1
        ? 'bg-dark-100/50 dark:bg-dark-800/25 text-dark-700/50 dark:text-dark-300/25 cursor-default'
        : 'hover:bg-dark-200 dark:hover:bg-dark-900'}">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 rtl:rotate-180" viewBox="0 0 20 20" fill="currentColor">
        <path
          fill-rule="evenodd"
          d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
          clip-rule="evenodd"></path>
      </svg>
      <span class="hidden sm:block">{$_('Previous')}</span>
    </button>
    <button
      type="button"
      on:click="{nextPage}"
      disabled="{Math.ceil(page * per_page) >= total}"
      class="ltr:ml-3 rtl:mr-3 flex items-center py-1 px-2 text-dark-700 dark:text-dark-300 bg-dark-100 dark:bg-dark-800 rounded-sm text-sm {Math.ceil(
        page * per_page
      ) >= total
        ? 'bg-dark-100/50 dark:bg-dark-800/25 text-dark-700/50 dark:text-dark-300/25 cursor-default'
        : 'hover:bg-dark-200 dark:hover:bg-dark-900'}">
      <span class="hidden sm:block">{$_('Next')}</span>
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 rtl:rotate-180" viewBox="0 0 20 20" fill="currentColor">
        <path
          fill-rule="evenodd"
          d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
          clip-rule="evenodd"></path>
      </svg>
    </button>
  </div>
</nav>
<!-- {/if} -->
