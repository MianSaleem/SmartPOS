<script lang="ts">
import { _ } from '@app/i18n';
import { createEventDispatcher } from 'svelte';

export let value;
export let width = 'w-28';
export let padding = 'py-2';
const dispatch = createEventDispatcher();

$: {
  dispatch('input', { value });
}
</script>

<div
  class="{width} dark:bg-dark-700 dark:border-dark-700 focus-within:border-primary-300 focus-within:ring-primary-300 relative flex flex-row items-stretch self-center rounded-md border bg-white focus-within:ring-2"
>
  <button
    aria-label={$_('Decrease')}
    type="button"
    on:click={() => value--}
    class="dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-900 text-dark-700 hover:text-dark-800 dark:text-dark-300 dark:hover:text-dark-100 flex w-10 items-center justify-center border-0 bg-white outline-hidden focus:ring-0 focus:outline-hidden ltr:rounded-l-md rtl:rounded-r-md"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path fill-rule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clip-rule="evenodd"></path>
    </svg>
  </button>
  <input
    step="0.01"
    type="number"
    bind:value={value}
    class="{padding} skip text-dark-800 dark:text-dark-100 dark:bg-dark-700 placeholder-dark-400 dark:placeholder-dark-500 block w-full border-transparent bg-white px-1 text-center focus:m-px focus:border-0 focus:ring-0 focus:outline-hidden sm:text-sm"
  />
  <button
    aria-label={$_('Increase')}
    type="button"
    on:click={() => value++}
    class="dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-900 text-dark-700 hover:text-dark-800 dark:text-dark-300 dark:hover:text-dark-100 flex w-10 items-center justify-center border-0 bg-white outline-hidden focus:ring-0 focus:outline-hidden ltr:rounded-r-md rtl:rounded-l-md"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path
        fill-rule="evenodd"
        d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
        clip-rule="evenodd"
      ></path>
    </svg>
  </button>
</div>
