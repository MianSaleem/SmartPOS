<script lang="ts">
import { _ } from '@app/i18n';
import { onMount } from 'svelte';
import Loading from './Loading.svelte';
import { fly } from 'svelte/transition';
import { createEventDispatcher } from 'svelte';

let search;
let results = [];
let open = false;
let loading = false;

export let id: string;
export let label = '';
export let placeholder = '';
export let labelKey = 'label';
export let hideEmptyState = false;
export let loadOptions = undefined;
export const suggestions: any[] = [];

onMount(() => (results = suggestions));
const dispatch = createEventDispatcher();

async function getResults(e) {
  loading = true;
  results = await loadOptions(e.target.value);
  if (results.length == 1) {
    suggestionClicked(results[0]);
  }
  loading = false;
}

function hide(e, later = false) {
  e?.preventDefault();
  if (later) {
    setTimeout(() => {
      open = false;
      search = '';
      results = [];
    }, 100);
  }
}

function show() {
  open = true;
}

function reset() {
  search = '';
  results = [];
}

function suggestionClicked(result) {
  dispatch('select', result);
  results = [];
  open = false;
  search = '';
}
</script>

<div class="w-full">
  <div class="flex items-center justify-between">
    {#if label}
      <label for={id} class="label mb-1">{$_(label)}</label>
    {/if}
  </div>

  <div class="relative">
    <div
      class="focus-within:ring-primary-300 focus-within:border-primary-300 border-dark-200 dark:border-dark-700 text-dark-800 dark:text-dark-100 dark:bg-dark-700 relative flex w-full items-center rounded-md border bg-white focus-within:ring-2 sm:text-sm"
    >
      {#if loading}
        <Loading imageOnly size="w-5 h-5 absolute top-2 right-2" />
      {/if}

      <div class="text-dark-400 dark:text-dark-500 pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <slot name="prefix">
          <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clip-rule="evenodd"
            ></path>
          </svg>
        </slot>
      </div>
      <input
        id={id}
        on:focus={show}
        on:click={show}
        autoCorrect="off"
        autocomplete="off"
        autocapitalize="off"
        bind:value={search}
        on:input={getResults}
        on:blur={e => hide(e, true)}
        placeholder={placeholder || label}
        class="text-dark-700 dark:text-dark-100 placeholder:text-dark-400 dark:placeholder:text-dark-500 block w-full rounded-md border-0 bg-transparent py-1.5 pl-10 focus:border-0 focus:ring-0 focus:outline-hidden sm:text-sm sm:leading-6 dark:bg-transparent"
      />
    </div>

    <!-- <div> -->
    <!-- {#if clearable && search}
      <button
        type="button"
        on:click="{reset}"
        class=" focus:outline-hidden absolute top-0 right-8 border border-transparent p-2 text-dark-500 dark:text-dark-400 hover:text-red-500">
        x
      </button>
    {/if} -->
    <!-- {#if loading}
      <Loading imageOnly size="w-5 h-5 absolute top-2 right-2" />
    {/if} -->

    <!-- <slot name="prefix">
      <svg class="ml-2 text-dark-400 dark:text-dark-500 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
        <path
          fill-rule="evenodd"
          d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
          clip-rule="evenodd"></path>
      </svg>
    </slot>

    <input
      id="{id}"
      on:focus="{show}"
      on:click="{show}"
      autoCorrect="off"
      autocomplete="off"
      autocapitalize="off"
      bind:value="{search}"
      on:input="{getResults}"
      placeholder="{placeholder || label}"
      class="flex-1 grow placeholder-dark-400 dark:placeholder-dark-500 bg-transparent dark:bg-transparent border-0 outline-hidden focus:outline-hidden focus:border-0 focus:ring-0" /> -->

    {#if open && results && results.length}
      <div out:fly|global={{ duration: 100, y: 25 }} class="absolute top-full z-20 mt-2 w-full rounded-md">
        <ul
          class="dark:bg-dark-700 dark:border-dark-700 max-h-56 overflow-auto rounded-md border bg-white text-base focus:outline-hidden sm:text-sm"
        >
          {#each results as result, index}
            <li>
              <button
                type="button"
                id={id + '-' + index}
                on:click={() => suggestionClicked(result)}
                class="text-dark-900 dark:text-dark-100 hover:bg-dark-100 hover:text-dark-700 dark:hover:bg-dark-800 dark:hover:text-dark-100 relative flex w-full items-center py-2 text-left select-none focus:rounded-none focus:ring-0 focus:outline-hidden"
              >
                <span class="ml-3 block truncate font-normal">
                  {result[labelKey] || result}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    {:else if !hideEmptyState && !results.length}
      <div out:fly|global={{ duration: 100, y: 25 }} class="absolute top-full z-20 mt-2 w-full rounded-md">
        <ul
          class="dark:bg-dark-700 dark:border-dark-700 max-h-56 overflow-auto rounded-md border bg-white text-base focus:outline-hidden sm:text-sm"
        >
          <li class="relative cursor-default bg-blue-600 py-2 text-white select-none">
            <div class="flex items-center">
              <span class="ml-3 block truncate font-normal">
                {#if loading}
                  {$_('Searching for results')}...
                {:else}
                  {$_('No result suggestions to list.')}
                {/if}
              </span>
            </div>
          </li>
        </ul>
      </div>
    {/if}
  </div>
</div>
