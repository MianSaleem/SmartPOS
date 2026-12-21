<script lang="ts">
import { _ } from '@app/i18n';
import { createEventDispatcher } from 'svelte';

// Search input for listing pages. Debounces typing and dispatches `search`
// with the current value; clearing dispatches immediately.
export let value = '';
export let placeholder = '';
export let id = 'list-search';

const dispatch = createEventDispatcher();
let timer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  if (timer) clearTimeout(timer);
  dispatch('search', value);
}

function onInput() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(emit, 300);
}

function clear() {
  value = '';
  emit();
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault();
    emit();
  }
}
</script>

<div class="relative w-full max-w-md">
  <label for={id} class="sr-only">{$_('Search')}</label>
  <div class="pointer-events-none absolute inset-y-0 flex items-center ltr:left-0 ltr:pl-3 rtl:right-0 rtl:pr-3">
    <svg class="text-dark-400 h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fill-rule="evenodd"
        d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
        clip-rule="evenodd"
      ></path>
    </svg>
  </div>
  <input
    id={id}
    type="text"
    bind:value={value}
    on:input={onInput}
    on:keydown={onKeydown}
    class="input ltr:pl-9 rtl:pr-9"
    placeholder={placeholder || $_('Search')}
    autocomplete="off"
  />
  {#if value}
    <button
      type="button"
      on:click={clear}
      aria-label={$_('Clear search')}
      class="text-dark-400 hover:text-dark-600 dark:hover:text-dark-200 absolute inset-y-0 flex items-center ltr:right-0 ltr:pr-3 rtl:left-0 rtl:pl-3"
    >
      <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
          clip-rule="evenodd"
        ></path>
      </svg>
    </button>
  {/if}
</div>
