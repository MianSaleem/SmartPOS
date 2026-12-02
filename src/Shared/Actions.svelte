<script lang="ts">
import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import Confirm from '@shared/Confirm.svelte';
import Loading from '@shared/Loading.svelte';

export let data: any;
export let edit = false;
export let printing = false;
export let trail = undefined;
export const model = undefined;
export let showData = undefined;
export let editData = undefined;
export let printData = undefined;
export let deleteData = undefined;
</script>

<div class="flex items-center justify-end gap-x-4 gap-y-2 ltr:-mr-1 rtl:-ml-1">
  {#if printData}
    <button
      aria-label={$_('Print')}
      type="button"
      disabled={printing}
      on:click={() => printData(data)}
      class="text-primary-600 relative -m-2 flex w-8 items-center justify-center rounded-sm p-2 {printing && printing == data.id
        ? ''
        : 'disabled:text-dark-500/75 disabled:bg-dark-100 dark:disabled:bg-dark-700 disabled:opacity-75'}"
    >
      {#if printing && printing == data.id}
        <div class="h-5 w-5"></div>
        <Loading imageOnly size="absolute top-0 m-1 w-5 h-5" />
      {:else}
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
            clip-rule="evenodd"
          ></path>
        </svg>
      {/if}
    </button>
  {/if}
  {#if showData}
    <button aria-label={$_('View')} type="button" on:click={() => showData(data)} class="text-primary-600 -m-2 rounded-sm p-2 focus:z-10">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"></path>
        <path
          fill-rule="evenodd"
          d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
          clip-rule="evenodd"
        ></path>
      </svg>
    </button>
  {/if}
  {#if trail}
    <button
      aria-label={$_('View Trail')}
      type="button"
      on:click={() => trail(data)}
      class="text-primary-600 -m-2 rounded-sm p-2 focus:z-10"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="h-5 w-5">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
        ></path>
      </svg>
    </button>
  {/if}
  {#if editData && (edit || $AppUser.admin || $AppUser.manager)}
    <button aria-label={$_('Edit')} type="button" on:click={() => editData(data)} class="-m-2 rounded-sm p-2 text-yellow-600 focus:z-10">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z"></path>
        <path
          fill-rule="evenodd"
          d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
          clip-rule="evenodd"
        ></path>
      </svg>
    </button>
  {/if}
  {#if deleteData && $AppUser.admin}
    <Confirm confirmText="Yes, delete" cancelText="No" let:confirm={confirmThis}>
      <button
        aria-label={$_('Delete')}
        type="button"
        on:click={() => confirmThis(deleteData, data)}
        class="text-error-600 -m-2 rounded-sm p-2 focus:z-10"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
            clip-rule="evenodd"
          ></path>
        </svg>
      </button>
      <span slot="title">{$_('Delete Record?')}</span>
      <span slot="description">{$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the record?')}</span>
    </Confirm>
  {/if}
</div>
