<script lang="ts">
import { createEventDispatcher, onMount, tick } from 'svelte';
import { _ } from '@app/i18n';
import Modal from '@shared/Modal.svelte';
import { _register } from '@stores/Register';
import { AppUser } from '@stores/AppUser';
import { notifications } from '@stores/Notifications';
import InputNumber from '@shared/InputNumber.svelte';

const dispatch = createEventDispatcher();

let cash_in_hand = '';
let note = '';
let loading = false;
let errors: any = {};

onMount(async () => {
  await tick();
  document.getElementById('cash_in_hand')?.focus();
});

async function openRegister() {
  errors = {};

  if (cash_in_hand < 0) {
    errors.cash_in_hand = $_('Cash in hand cannot be negative');
    return;
  }

  loading = true;

  try {
    const register = await _register.$open($AppUser?.id || '', cash_in_hand, note);
    notifications.success($_('Register opened successfully'));
    dispatch('opened', register);
    // dispatch('close');
  } catch (err: any) {
    console.error('Error opening register:', err);
    notifications.error(err?.message || $_('Failed to open register'));
  } finally {
    loading = false;
  }
}

function handleClose() {
  if (!loading) {
    dispatch('close');
  }
}
</script>

<Modal on:close="{handleClose}" closeable="{!loading}" maxWidth="max-w-sm">
  <div class="">
    <div class="flex items-center justify-between">
      <h3 class="text-lg font-medium leading-6 text-dark-900 dark:text-white">
        {$_('Open Register')}
      </h3>
    </div>

    <div class="mb-6 mt-2">
      <p class="text-sm text-dark-500 dark:text-dark-400 mb-4">
        {$_('Please enter the starting cash amount in the register to begin your shift.')}
      </p>

      <div class="space-y-4">
        <!-- Cash in Hand -->
        <div>
          <label for="cash_in_hand" class="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-1">
            {$_('Cash in Hand')}
          </label>
          <input type="number" id="cash_in_hand" name="cash_in_hand" bind:value="{cash_in_hand}" class="input" />
          <!-- <InputNumber bind:value="{cash_in_hand}" width="w-full" /> -->
          {#if errors.cash_in_hand}
            <p class="mt-1 text-sm text-red-600 dark:text-red-400">{errors.cash_in_hand}</p>
          {/if}
        </div>

        <!-- Note -->
        <!-- <div>
          <label for="note" class="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-1">
            {$_('Note')} ({$_('Optional')})
          </label>
          <textarea
          rows="3"
            id="note"
            class="input"
            bind:value="{note}"
            disabled="{loading}"
            placeholder="{$_('Add any notes about this register opening')}"></textarea>
        </div> -->
      </div>
    </div>

    <!-- Actions -->
    <div class="flex justify-end space-x-4">
      <button
        type="button"
        on:click="{handleClose}"
        disabled="{loading}"
        class="px-4 py-2 text-sm font-medium text-dark-700 dark:text-dark-300 bg-white dark:bg-dark-800 border border-dark-300 dark:border-dark-600 rounded-md hover:bg-dark-50 dark:hover:bg-dark-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed">
        {$_('Cancel')}
      </button>
      <button
        type="button"
        on:click="{openRegister}"
        disabled="{loading}"
        class="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed">
        {#if loading}
          <svg class="inline w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        {/if}
        {$_('Open Register')}
      </button>
    </div>
  </div>
</Modal>
