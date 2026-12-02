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
  class="{width} self-center flex flex-row items-stretch rounded-md relative bg-white dark:bg-dark-700 border dark:border-dark-700 focus-within:border-primary-300 focus-within:ring-2 focus-within:ring-primary-300">
  <button aria-label="{$_('Decrease')}"
    type="button"
    on:click="{() => value--}"
    class="flex items-center justify-center bg-white dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-900 text-dark-700 hover:text-dark-800 dark:text-dark-300 dark:hover:text-dark-100 w-10 ltr:rounded-l-md rtl:rounded-r-md border-0 focus:ring-0 outline-hidden focus:outline-hidden">
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path fill-rule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clip-rule="evenodd"></path>
    </svg>
  </button>
  <input
    step="0.01"
    type="number"
    bind:value="{value}"
    class="{padding} skip w-full px-1 block border-transparent sm:text-sm text-dark-800 dark:text-dark-100 bg-white dark:bg-dark-700 placeholder-dark-400 dark:placeholder-dark-500 focus:border-0 focus:m-px text-center focus:outline-hidden focus:ring-0" />
  <button aria-label="{$_('Increase')}"
    type="button"
    on:click="{() => value++}"
    class="flex items-center justify-center bg-white dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-900 text-dark-700 hover:text-dark-800 dark:text-dark-300 dark:hover:text-dark-100 w-10 ltr:rounded-r-md rtl:rounded-l-md border-0 focus:ring-0 outline-hidden focus:outline-hidden">
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path
        fill-rule="evenodd"
        d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
        clip-rule="evenodd"></path>
    </svg>
  </button>
</div>
