<script lang="ts">
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { link, push } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import { Customer } from '@models/Customer';
import { _customer } from '@stores/Customer';
import Loading from '@shared/Loading.svelte';
import { _page, _state } from '@stores/AppState';
import { _transaction } from '@stores/Transaction';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';
import { format_datetime, format_number } from '@helpers/helpers';

let page = 1;
let loading = true;
export let params = {};
let customer: Customer = new Customer();
let data = { total_rows: 0, offset: 0, rows: [] };

onMount(async () => {
  customer = await _customer.$get(params.id);
  await getCustomerTransactions();
});

function changePage(p) {
  page = Number(p.detail);
  getCustomerTransactions();
}

async function getCustomerTransactions() {
  loading = true;
  data = await _transaction.$list(page, { account_id: customer.account.id });
  loading = false;
  if (document.getElementById('listings')) {
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Customer Statement')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0">
      <h1 class="text-lg font-medium leading-6 sm:truncate flex items-center">
        {$_('Customer Transactions')} ({customer.name} - {customer.id})
      </h1>
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <button
        type="button"
        on:click={() => print()}
        class="rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500 px-2 py-1"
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
      <a use:link href="/customers" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Customers')} </a>
    </div>
  </div>

  <div id="listings" class="flex-1 overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="align-middle inline-block min-w-full border-b border-dark-200 dark:border-dark-700">
        <table class="min-w-full">
          <thead class="relative z-20">
            <tr class="">
              <th
                class="w-56 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Date')}
              </th>
              <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Model')} ({$_('Action')})
              </th>
              <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider"
              >
                {$_('Credit')}
              </th>
              <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider"
              >
                {$_('Debit')}
              </th>
              <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider"
              >
                {$_('Balance')}
              </th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr>
                  <td class="px-6 py-3 max-w-xs whitespace-nowrap text-sm">
                    <div class="flex items-center gap-2">
                      <!-- {format_datetime(row.doc.data.created_at) || ''} -->
                      {format_datetime(row.doc.data.date) || ''}
                    </div>
                  </td>
                  <td class="px-6 py-3 text-sm capitalize">
                    {row.doc.data.model}
                    ({row.doc.data.details})
                    <!-- {row.doc.data.model}
                      ({row.doc.data.action}) -->
                  </td>
                  <td class="px-6 py-3 text-sm text-right">
                    <strong>{format_number(row.doc.data.credit) || ''}</strong>
                    <!-- <strong>{format_number(row.doc.data.credit) || ''}</strong> -->
                  </td>
                  <td class="px-6 py-3 text-sm text-right">
                    <!-- <div class="flex items-center justify-between">
                        {row.doc.data.type}:
                        <strong>{format_number(row.doc.data.number) || ''}</strong>
                      </div> -->
                    <strong>{format_number(row.doc.data.debit) || ''}</strong>
                    <!-- <strong>{format_number(row.doc.data.debit) || ''}</strong> -->
                  </td>
                  <td class="px-6 py-3 text-sm text-right">
                    {#if row.doc.data.balance >= 0}
                      <div class="flex items-center justify-between">
                        <span class="text-dark-500 dark:text-dark-400">{$_('Due')}:</span>
                        <strong>{format_number(row.doc.data.balance)}</strong>
                      </div>
                    {:else}
                      <div class="flex items-center justify-between">
                        <span class="text-dark-500 dark:text-dark-400">{$_('Adv.')}:</span>
                        <strong>{format_number(0 - row.doc.data.balance)}</strong>
                      </div>
                    {/if}
                  </td>
                </tr>
              {/each}
            {:else}
              <tr>
                <td colspan="100" class="px-6 py-3 whitespace-nowrap text-sm">
                  {$_('No data to display')}
                </td>
              </tr>
            {/if}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
  <Pagination total={data.total_rows} page={page} on:change={changePage} />
</div>
