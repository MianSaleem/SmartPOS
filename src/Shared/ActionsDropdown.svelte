<script lang="ts">
import { fly } from 'svelte/transition';
import { clickOutside } from '@app/Helpers/clickOutside.js';

import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import Confirm from '@shared/Confirm.svelte';
import { _showingDropdown } from '@stores/AppState';
import { tick } from 'svelte';
import { purchase_balance, sale_balance } from '@helpers/Order';

let position = '';
export let data: any;
export let receipt = undefined;
export let showData = undefined;
export let editData = undefined;
export let shareData = undefined;
export let addPayment = undefined;
export let deleteData = undefined;
export let duplicateData = undefined;

let show = false;
// Payment is offered for sales and purchases; each has its own balance-due calculation.
$: balanceDue = data?.table == 'purchases' ? purchase_balance(data) : sale_balance(data);
async function toggle(e) {
  show = !show;
  await tick();
  position = 'ltr:origin-top-right rtl:origin-top-left absolute ltr:right-10 rtl:left-10 top-0';
  let listings = document.getElementById('listings').getBoundingClientRect();
  if (e.clientY > listings.height) {
    position = 'ltr:origin-bottom-right rtl:origin-bottom-left absolute ltr:right-10 rtl:left-10 bottom-0';
  }
}

function close() {
  show = false;
}

async function showDropdown(confirmThis, deleteRow, data) {
  let sp = document.getElementById('listings').scrollTop;
  _showingDropdown.update(d => ({ ...d, showing: true, sp }));
  await tick();
  confirmThis(deleteRow, data);
}

function deleteRow(data) {
  deleteData(data);
  show = false;
}
</script>

<!-- <svelte:window on:keydown="{handle_keydown}" /> -->
<!-- bind:this="{dropdown}" -->
<div use:clickOutside on:click_outside={close} class="z-0 flex items-center justify-end focus-within:z-40">
  <div class="relative z-0">
    <!-- a <div>, not a <button>: the slotted trigger is itself a button and buttons can't nest -->
    <div role="presentation" on:click={e => toggle(e)}>
      <slot name="button">
        <button
          type="button"
          class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white"
        >
          <span class="sr-only">{$_('Open action menu')}</span>
          <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"></path>
          </svg>
        </button>
      </slot>
    </div>

    {#if show}
      <div transition:fly|global={{ x: 20, duration: 200 }} class="z-10 {position}">
        <div class="relative z-20">
          <slot>
            <div
              class="dark:bg-dark-700 divide-dark-200 dark:divide-dark-600 mx-3 mt-1 w-48 divide-y rounded-md bg-white shadow-lg focus:outline-hidden"
            >
              <div class="py-1" role="none">
                {#if showData}
                  <button
                    type="button"
                    on:click={() => {
                      showData(data);
                      close();
                    }}
                    class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      xmlns="http://www.w3.org/2000/svg"
                      class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                    {$_('Show')}
                  </button>
                {/if}
                {#if receipt}
                  <button
                    type="button"
                    on:click={() => {
                      receipt(data);
                      close();
                    }}
                    class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      xmlns="http://www.w3.org/2000/svg"
                      class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M7 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V4a2 2 0 00-2-2H7zm3 14a1 1 0 100-2 1 1 0 000 2z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                    {$_('Receipt')}
                  </button>
                {/if}
                {#if addPayment && (Number(balanceDue) > 0 || data?.table == 'purchases')}
                  <button
                    type="button"
                    on:click={() => {
                      addPayment(data);
                      close();
                    }}
                    disabled={Number(balanceDue) <= 0 && data?.table != 'purchases'}
                    class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                  >
                    <svg
                      class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                    {$_('Payment')}
                  </button>
                {/if}
                {#if editData && ($AppUser.admin || $AppUser.manager)}
                  <button
                    type="button"
                    on:click={() => {
                      editData(data);
                      close();
                    }}
                    class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                  >
                    <svg
                      class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z"></path>
                      <path
                        fill-rule="evenodd"
                        d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                    {$_('Edit')}
                  </button>
                {/if}
                {#if duplicateData}
                  <button
                    type="button"
                    on:click={() => {
                      duplicateData(data);
                      close();
                    }}
                    class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                  >
                    <svg
                      class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z"></path>
                      <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h8a2 2 0 00-2-2H5z"></path>
                    </svg>
                    {$_('Duplicate')}
                  </button>
                {/if}
                {#if shareData && ($AppUser.admin || $AppUser.manager)}
                  <button
                    type="button"
                    on:click={() => {
                      shareData(data);
                      close();
                    }}
                    class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                  >
                    <svg
                      class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z"
                      ></path>
                    </svg>
                    {$_('Share')}
                  </button>
                {/if}
              </div>
              {#if deleteData && $AppUser.admin}
                <div class="py-1" role="none">
                  <Confirm confirmText="Yes, delete" cancelText="No" let:confirm={confirmThis} ddReset={true}>
                    <button
                      type="button"
                      on:click={() => {
                        showDropdown(confirmThis, deleteRow, data);
                        // confirmThis(deleteRow, data);
                      }}
                      class="hover:bg-dark-100 dark:hover:bg-dark-800 text-dark-700 dark:text-dark-300 group flex w-full items-center px-4 py-2 text-sm focus:border-transparent focus:ring-0"
                    >
                      <svg
                        class="text-dark-400 group-hover:text-dark-500 h-5 w-5 ltr:mr-3 rtl:ml-3"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fill-rule="evenodd"
                          d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                          clip-rule="evenodd"
                        ></path>
                      </svg>
                      {$_('Delete')}
                    </button>
                    <span slot="title">{$_('Delete Record?')}</span>
                    <span slot="description">
                      {$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the record?')}
                    </span>
                  </Confirm>
                </div>
              {/if}
            </div>
          </slot>
        </div>
      </div>
    {/if}
  </div>
</div>
