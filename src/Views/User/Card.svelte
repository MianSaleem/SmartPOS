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
  <div class="border-dark-200 dark:border-dark-700 flex w-full items-center justify-between border-b print:border-0">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="flex px-4 py-5 sm:px-6 print:hidden">
        <div>
          <h3 class="text-lg leading-6 font-medium">
            {$_('Staff Card')} ({$_app_settings.company})
          </h3>
          <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">
            {$_('Please view the staff card below.')}
          </p>
        </div>
        <div class="absolute top-0 flex items-center gap-2 pt-4 ltr:right-0 ltr:pr-4 rtl:left-0 rtl:pl-4">
          <button
            type="button"
            on:click={() => print()}
            class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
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
            class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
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
        class="bg-dark-50 dark:bg-dark-800 border-dark-200 dark:border-dark-700 -mx-6 border-t px-6 pt-4 print:border-0 print:dark:bg-white"
      >
        <div
          class="dark:border-dark-700 print:border-dark-200 flex flex-col items-center justify-center gap-2 overflow-hidden rounded-md border-b px-4 py-2 sm:px-6 print:border-2 print:p-4"
        >
          <div class="mx-auto max-h-24 w-40">
            {#if $_app_settings.logo}
              <img src={URL.createObjectURL($_app_settings.logo)} alt={$_app_settings.company} class="max-h-full max-w-full" />
            {/if}
          </div>
          <div class="w-full">
            <h3 class="mb-4 text-center text-lg font-bold">{user.name}</h3>
            <div class="mb-6 flex w-full flex-col items-center justify-center gap-4">
              <div class="h-[150px] w-[150px] overflow-hidden rounded-sm">
                {#if token}
                  <!-- Same format the login screen expects: username:::code -->
                  <QRcode value={user.username + ':::' + token} size={150} color="#000000" background="#FFFFFF" />
                {/if}
              </div>
              <button type="button" on:click={regenerate} disabled={regenerating || !token} class="btn-secondary text-sm print:hidden">
                {$_('Issue new card code')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
