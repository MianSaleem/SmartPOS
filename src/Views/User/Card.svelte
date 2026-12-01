<script lang="ts">
import { pop } from 'svelte-spa-router';
// import Barcode from 'svelte-barcode';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { _user } from '@stores/User';
import { AppUser } from '@stores/AppUser';
import QRcode from '@shared/Qrcode.svelte';
import { _app_settings } from '@stores/AppData';
import { notifications } from '@stores/Notifications';

export let user;
let token = null;
let regenerating = false;
const close = () => dispatch('close');
const dispatch = createEventDispatcher();

onMount(async () => {
  if (!$AppUser.admin) {
    pop();
    return;
  }
  token = await _user.$cardToken(user.id);
});

async function regenerate() {
  regenerating = true;
  token = await _user.$regenerateCardToken(user.id);
  regenerating = false;
  notifications.success($_('Success!'), $_('New card code issued. Previously printed cards no longer work.'));
}

function print() {
  window.print();
}
</script>

<div class="-m-6 flex-1 overflow-hidden focus:outline-hidden">
  <div class="flex w-full items-center justify-between border-b border-dark-200 dark:border-dark-700 print:border-0">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="print:hidden flex px-4 py-5 sm:px-6">
        <div>
          <h3 class="text-lg leading-6 font-medium">
            {$_('Staff Card')} ({$_app_settings.company})
          </h3>
          <p class="mt-1 max-w-2xl text-sm text-dark-500 dark:text-dark-400">
            {$_('Please view the staff card below.')}
          </p>
        </div>
        <div class="flex absolute top-0 ltr:right-0 rtl:left-0 pt-4 ltr:pr-4 rtl:pl-4 items-center gap-2">
          <button
            type="button"
            on:click={() => print()}
            class="print:hidden bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
          >
            <span class="sr-only">{$_('Print')}</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
                clip-rule="evenodd"
              ></path>
            </svg>
          </button>
          <button
            type="button"
            on:click={close}
            class="print:hidden bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
          >
            <span class="sr-only">{$_('Close')}</span>
            <svg
              class="h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>
      <div
        class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white border-t border-dark-200 dark:border-dark-700 print:border-0 -mx-6 pt-4 px-6"
      >
        <div
          class="flex flex-col items-center justify-center gap-2 px-4 sm:px-6 py-2 border-b dark:border-dark-700 rounded-md print:border-2 print:p-4 print:border-dark-200 overflow-hidden"
        >
          <div class="max-h-24 w-40 mx-auto">
            {#if $_app_settings.logo}
              <img src={URL.createObjectURL($_app_settings.logo)} alt={$_app_settings.company} class="max-h-full max-w-full" />
            {/if}
          </div>
          <div class="w-full">
            <h3 class="text-lg text-center font-bold mb-4">{user.name}</h3>
            <div class="flex w-full flex-col items-center justify-center gap-4 mb-6">
              <div class="rounded-sm overflow-hidden w-[150px] h-[150px]">
                {#if token}
                  <!-- Same format the login screen expects: username:::code -->
                  <QRcode value={user.username + ':::' + token} size={150} color="#000000" background="#FFFFFF" />
                {/if}
              </div>
              <button type="button" on:click={regenerate} disabled={regenerating || !token} class="print:hidden btn-secondary text-sm">
                {$_('Issue new card code')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
