<script lang="ts">
// Tauri
import { invoke } from '@tauri-apps/api/core';
import { dataDir, join } from '@tauri-apps/api/path';
import { writeFile } from '@tauri-apps/plugin-fs';

import dayjs from 'dayjs';
import { push } from 'svelte-spa-router';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import Modal from '@shared/Modal.svelte';
import { _register } from '@stores/Register';
import { _app_settings } from '@app/Stores/AppData';
import { notifications } from '@stores/Notifications';
import { _state, _app_printers, _cash_drawer } from '@stores/AppState';
import { format_date, format_datetime, format_number, readFileAsync, base64ToArrayBuffer, padString } from '@helpers/helpers';

const dispatch = createEventDispatcher();

export let register: any;

let note = '';
let loading = false;
let summary: any = null;
let loadingSummary = true;
let actualAmounts: any = {};
let showDifferences = false;
let paymentMethodTotals: any[] = [];

onMount(async () => {
  try {
    summary = await _register.$getSummary(register.id);
    note = register.note || '';

    paymentMethodTotals = summary?.paymentMethodTotals || [];

    paymentMethodTotals.forEach((total: any) => {
      if (total.method === 'Cash') {
        actualAmounts[total.method] =
          register.status == 'Closed'
            ? register.submitted_totals.find((t: any) => t.method === total.method)?.amount
            : (parseFloat(total.amount) || 0) + (register.cash_in_hand || 0);
      } else {
        actualAmounts[total.method] =
          register.status == 'Closed'
            ? register.submitted_totals.find((t: any) => t.method === total.method)?.amount
            : parseFloat(total.amount) || 0;
      }
    });
  } catch (error) {
    console.error('Error loading register summary:', error);
    notifications.error($_('Failed to load register summary'));
  } finally {
    loadingSummary = false;
  }
});

function calculateDifference(method: string) {
  const expected = getExpectedAmount(method);
  const actual = actualAmounts[method] || 0;
  return actual - expected;
}

function getExpectedAmount(method: string) {
  const salesAmount = parseFloat(paymentMethodTotals?.find((t: any) => t.method === method)?.amount || '0');
  if (method === 'Cash') {
    return (register.cash_in_hand || 0) + salesAmount;
  }
  return salesAmount;
}

async function closeRegister() {
  loading = true;

  try {
    // Add actual amounts to note
    const differencesNote = Object.keys(actualAmounts)
      .map(method => {
        const diff = calculateDifference(method);
        return `${method}: Expected ${format_number(getExpectedAmount(method))}, Actual ${format_number(actualAmounts[method])}, Difference ${format_number(diff)}`;
      })
      .join('\n');

    const fullNote = note ? `${note}\n\n${differencesNote}` : differencesNote;

    await _register.$close(register, actualAmounts, paymentMethodTotals, fullNote);
    notifications.success($_('Register closed successfully'));
    dispatch('closed');
    dispatch('close');
    push('/registers');
  } catch (err: any) {
    console.error('Error closing register:', err);
    notifications.error(err?.message || $_('Failed to close register'));
  } finally {
    loading = false;
  }
}

function handleClose() {
  if (!loading) {
    dispatch('close');
  }
}

async function printNow() {
  let printers = $_app_printers.filter(p => p.receipt);

  if ($_app_printers && printers.length) {
    for (const p of printers) {
      // console.log('p.chars_per_line', p.chars_per_line);

      let cpl = Number(p.chars_per_line) || 42;

      let ext = null;
      let logo = null;

      try {
        if ($_app_settings.logo) {
          ext = $_app_settings.logo.type.split('/').pop();
          logo = await join(await dataDir(), 'smartpos', 'logo.' + ext);
          let contentBuffer = await readFileAsync($_app_settings.logo);
          contentBuffer = base64ToArrayBuffer(contentBuffer.toString().split(',').pop());
          await writeFile(logo, new Uint8Array(contentBuffer));
        }
      } catch (e) {}

      var heading = $_app_settings.company;
      var item_text = '';
      var totals_text = '';

      if ($_app_settings.company_no) {
        heading += $_('Reg') + ': ' + $_app_settings.company_no + '\n';
      }
      if ($_app_settings.tax_number) {
        heading += $_('Tax No.') + ': ' + $_app_settings.tax_number + '\n';
      }
      if ($_app_settings.address || $_app_settings.state) {
        heading += $_app_settings.address + ' ' + $_app_settings.state + ' ' + $_app_settings.country + '\n';
      }
      if ($_app_settings.phone) {
        heading += $_app_settings.phone + '\n';
      }
      if ($_app_settings.email) {
        heading += $_app_settings.email + '\n';
      }

      let scol = cpl / 2 / 2;
      let lcol = cpl / 2 + scol;
      // console.log(Math.floor(lcol), Math.ceil(scol));

      totals_text += padString($_('Total Sales') + ' :', Math.floor(lcol), true);
      totals_text += padString(summary.salesCount, Math.ceil(scol), true);
      totals_text += '\n';

      totals_text += padString($_('Sales Amount') + ' :', Math.floor(lcol), true);
      totals_text += padString(format_number(summary.totalSales), Math.ceil(scol), true);
      totals_text += '\n';

      totals_text += padString($_('Tax Collected') + ' :', Math.floor(lcol), true);
      totals_text += padString(format_number(summary.totalTax), Math.ceil(scol), true);
      totals_text += '\n';

      totals_text += padString($_('Discounts Given') + ' :', Math.floor(lcol), true);
      totals_text += padString(format_number(summary.totalDiscount), Math.ceil(scol), true);
      totals_text += '\n';

      if (paymentMethodTotals && paymentMethodTotals.length > 0) {
        totals_text += '\n' + $_('Payment Methods') + '\n';
        for (let total of paymentMethodTotals) {
          totals_text += padString(total.method + ' :', Math.floor(lcol), true);
          totals_text += padString(format_number(total.amount), Math.ceil(scol), true);
          totals_text += '\n';
          totals_text += padString($_('Actual Amount') + ' :', Math.floor(lcol), true);
          totals_text += padString(format_number(actualAmounts[total.method]), Math.ceil(scol), true);
          totals_text += '\n';
        }
      }

      let data = {
        store_name: $_app_settings.company,
        heading,
        header: $_('Register Details'),
        cash_drawer: $_cash_drawer,
        info: `${$_('Opened at')}: ${format_datetime(register.opened_at)}\n${$_('Cash in Hand')}: ${format_number(register.cash_in_hand)}\n${$_('Closed at')}: ${format_datetime(register.closed_at)}`,
        items: item_text,
        totals: totals_text,
        footer: (register.note ? register.note + '\n' : '') + $_('Printed on') + ': ' + format_datetime(dayjs()),
      };

      // console.log(data);

      await invoke('print_json', {
        message: JSON.stringify({
          logo,
          logo_ext: ext,
          type: '',
          printer: p,
          data,
        }),
      }).catch(console.log);
      _cash_drawer.set(false);
    }
  } else {
    window.print();
  }
}
</script>

<Modal on:close={handleClose} closeable={!loading} maxWidth="max-w-lg">
  <div class="absolute top-4 right-12">
    <button
      type="button"
      on:click={() => printNow()}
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
  </div>
  <div class="-m-6">
    <div class="space-y-4">
      <div class="flex items-center justify-between px-6 pt-4">
        <h3 class="text-dark-900 text-lg leading-6 font-medium dark:text-white">
          {$_('Register Details')}
        </h3>
      </div>

      {#if loadingSummary}
        <div class="flex justify-center py-8">
          <svg class="text-primary-600 h-8 w-8 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        </div>
      {:else if summary}
        <div class="space-y-6 px-6">
          <!-- Register Info -->
          <div class="bg-dark-50 dark:bg-dark-800 rounded-lg p-4">
            <h4 class="text-dark-900 mb-3 text-sm font-medium dark:text-white">{$_('Register Information')}</h4>
            <dl class="grid {register.status == 'Closed' ? 'grid-cols-3' : 'grid-cols-2'} gap-3 text-sm">
              <div>
                <dt class="text-dark-500 dark:text-dark-400">{$_('Opened At')}</dt>
                <dd class="text-dark-900 font-medium dark:text-white">
                  {format_datetime(register.opened_at)}
                </dd>
              </div>
              <div>
                <dt class="text-dark-500 dark:text-dark-400">{$_('Opening Cash')}</dt>
                <dd class="text-dark-900 font-medium dark:text-white">
                  {format_number(register.cash_in_hand)}
                </dd>
              </div>
              {#if register.status == 'Closed'}
                <div>
                  <dt class="text-dark-500 dark:text-dark-400">{$_('Closed at')}</dt>
                  <dd class="text-dark-900 font-medium dark:text-white">
                    {format_datetime(register.closed_at)}
                  </dd>
                </div>
              {/if}
            </dl>
          </div>

          <!-- Sales Summary -->
          <div class="bg-dark-50 dark:bg-dark-800 rounded-lg p-4">
            <h4 class="text-dark-900 mb-3 text-sm font-medium dark:text-white">{$_('Sales Summary')}</h4>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="text-dark-500 dark:text-dark-400">{$_('Total Sales')}</dt>
                <dd class="text-dark-900 font-medium dark:text-white">{summary.salesCount}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-dark-500 dark:text-dark-400">{$_('Sales Amount')}</dt>
                <dd class="text-dark-900 font-medium dark:text-white">{format_number(summary.totalSales)}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-dark-500 dark:text-dark-400">{$_('Tax Collected')}</dt>
                <dd class="text-dark-900 font-medium dark:text-white">{format_number(summary.totalTax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-dark-500 dark:text-dark-400">{$_('Discounts Given')}</dt>
                <dd class="text-dark-900 font-medium dark:text-white">{format_number(summary.totalDiscount)}</dd>
              </div>
            </dl>
          </div>

          <!-- Payment Methods Breakdown with Actual Amount Inputs -->
          {#if paymentMethodTotals && paymentMethodTotals.length > 0}
            <div class="bg-dark-50 dark:bg-dark-800 rounded-lg p-4">
              <div class="mb-3 flex items-center justify-between">
                <h4 class="text-dark-900 text-sm font-medium dark:text-white">{$_('Payment Methods')}</h4>
                <button
                  type="button"
                  on:click={() => (showDifferences = !showDifferences)}
                  class="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-xs"
                >
                  {showDifferences ? $_('Hide') : $_('Show')}
                  {$_('Differences')}
                </button>
              </div>
              <div class="space-y-3">
                {#each paymentMethodTotals as total}
                  {@const expectedAmount = getExpectedAmount(total.method)}
                  {@const actualAmount = actualAmounts[total.method] || 0}
                  {@const difference = actualAmount - expectedAmount}
                  <div class="dark:bg-dark-900 border-dark-200 dark:border-dark-700 rounded-md border bg-white p-3">
                    <div class="mb-2 flex items-center justify-between">
                      <span class="text-dark-900 text-sm font-medium dark:text-white">{total.method}</span>
                      {#if showDifferences}
                        <span
                          class="text-xs font-medium {difference === 0
                            ? 'text-green-600 dark:text-green-400'
                            : difference > 0
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-red-600 dark:text-red-400'}"
                        >
                          {difference === 0 ? $_('Exact') : difference > 0 ? '+' + format_number(difference) : format_number(difference)}
                        </span>
                      {/if}
                    </div>
                    <div class="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span class="text-dark-500 dark:text-dark-400 dark:text-dark-400 mb-1 block text-xs">{$_('Expected')}</span>
                        <div class="border-dark-300 dark:border-dark-600 text-dark-900 rounded-md border px-3 py-2 dark:text-white">
                          {format_number(expectedAmount)}
                        </div>
                      </div>
                      <div>
                        <span class="text-dark-500 dark:text-dark-400 dark:text-dark-400 mb-1 block text-xs">{$_('Actual Amount')}</span>
                        {#if !loading}
                          <input
                            type="number"
                            bind:value={actualAmounts[total.method]}
                            class="input"
                            disabled={register.status == 'Closed'}
                          />
                        {:else}
                          <div class="bg-dark-100 dark:bg-dark-800 text-dark-900 rounded-sm px-2 py-1.5 dark:text-white">
                            {format_number(actualAmounts[total.method] || 0)}
                          </div>
                        {/if}
                      </div>
                    </div>
                  </div>
                {/each}
              </div>
            </div>
          {/if}

          <!-- Expected Cash -->
          <div class="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800 rounded-lg border-2 p-4">
            <div class="flex items-center justify-between">
              <span class="text-primary-900 dark:text-primary-100 text-sm font-medium">{$_('Expected Cash in Drawer')}</span>
              <span class="text-primary-900 dark:text-primary-100 text-lg font-bold">
                {format_number(summary.expectedCash)}
              </span>
            </div>
            <p class="text-primary-700 dark:text-primary-300 mt-1 text-xs">
              {$_('Opening Cash')} + {$_('Cash Sales')}
            </p>
          </div>

          {#if register.status == 'Open'}
            <!-- Closing Note -->
            <div>
              <label for="close_note" class="text-dark-700 dark:text-dark-300 mb-1 block text-sm font-medium">
                {$_('Closing Note')} ({$_('Optional')})
              </label>
              <textarea
                id="close_note"
                bind:value={note}
                rows="3"
                disabled={loading}
                placeholder={$_('Add any notes about this register closing')}
                class="border-dark-300 dark:border-dark-600 focus:ring-primary-500 dark:bg-dark-800 w-full resize-none rounded-md border px-3 py-2 focus:ring-2 focus:outline-hidden dark:text-white"
              ></textarea>
            </div>
          {:else if register.note}
            <div
              class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-800 text-dark-900 rounded-md border p-4 text-sm whitespace-pre-wrap dark:text-white"
            >
              {register.note}
            </div>
          {/if}
        </div>
      {/if}

      <!-- Actions -->
      {#if register.status == 'Closed'}
        <div class="pb-3"></div>
      {/if}
      {#if register.status == 'Open'}
        <div class="flex justify-end space-x-3 px-6 pb-6 print:hidden">
          <button type="button" on:click={handleClose} disabled={loading} class="btn-secondary">
            {$_('Cancel')}
          </button>
          <button type="button" on:click={closeRegister} disabled={loading || loadingSummary} class="btn-default">
            {#if loading}
              <svg class="mr-2 inline h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            {/if}
            {$_('Close Register')}
          </button>
        </div>
      {/if}
    </div>
  </div>
</Modal>
