<script lang="ts">
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { push, querystring } from '@helpers/router';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import { _user } from '@stores/User';
import Modal from '@shared/Modal.svelte';
import { _state } from '@stores/AppState';
import Showsale from '../Sale/Show.svelte';
import { _customer } from '@stores/Customer';
import Loading from '@shared/Loading.svelte';
import Showkeeping from '../Keeping/Show.svelte';
import Showpayment from '../Payment/Show.svelte';
import ReportForm from '@shared/ReportForm.svelte';
import { _transaction } from '@stores/Transaction';
import Pagination from '@shared/Pagination.svelte';
import { format_number, format_date, format_datetime } from '@helpers/helpers';

let customer;
let page = 1;
let form = false;
let customers = [];
let loading = true;
let selected = null;
let showModal = false;
let form_data = {
  start_date: null,
  end_date: null,
  customer: null,
};
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if (showModal || form) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
  if ($querystring) {
    let parsed = parse($querystring);
    form_data.customer = parsed && parsed.customer_id ? parsed.customer_id : null;
    form_data.end_date = parsed && parsed.end_date ? parsed.end_date : null;
    form_data.start_date = parsed && parsed.start_date ? parsed.start_date : null;
  }
}

onMount(async () => {
  customers = await _customer.$all();
  getCustomerData();
});

function changePage(p) {
  page = Number(p.detail);
  getCustomerData();
}

function showform() {
  form = true;
}

function formUpdated(e) {
  form_data = e.detail;
  form = false;
  getCustomerData();
}

async function getCustomerData() {
  loading = true;
  if (form_data.customer) {
    customer = customers.find(c => c.id == form_data.customer);
    data = await _transaction.$list(page, {
      account_id: customer.account.id,
      start_date: form_data.start_date,
      end_date: form_data.end_date,
    });
    // data = await _customer.$report(page, form_data);
  }
  // data.rows = data.rows.map(r => ({ ...r.doc.data, id: r.doc._id }));
  loading = false;
  if (document.getElementById('listings')) {
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }
}

function showRecord(s) {
  selected = { ...s };
  showModal = true;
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
      <h1 class="text-lg font-medium leading-6 sm:truncate">
        {$_('Customer Statement')}
        {#if customer}
          ({customer.name})
        {/if}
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
      <!-- {#if $_state?.active}
            <a use:link href="/sales/import" class="order-0 btn-secondary sm:order-1 sm:ml-3"> {$_('Import')} </a>
          {/if} -->
      <button on:click={() => showform()} class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
        {$_('Customize')}
      </button>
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
                class="w-64 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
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
                    {row.doc.data.model_id || ''}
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
                    {#if row.doc.data.balance <= 0}
                      <div class="flex items-center justify-between">
                        <span class="text-dark-500 dark:text-dark-400">{$_('Due')}:</span>
                        <strong>{format_number(0 - row.doc.data.balance)}</strong>
                      </div>
                    {:else}
                      <div class="flex items-center justify-between">
                        <span class="text-dark-500 dark:text-dark-400">{$_('Adv.')}:</span>
                        <strong>{format_number(row.doc.data.balance)}</strong>
                      </div>
                    {/if}
                  </td>
                </tr>
              {/each}
            {:else}
              <tr>
                <td colspan="100" class="px-6 py-3 whitespace-nowrap text-sm">
                  {$_('No data to display')}
                  {#if !form_data.customer}
                    <div>
                      <button on:click={() => showform()}>
                        {$_('Please select Customer')}
                      </button>
                    </div>
                  {/if}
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

{#if showModal}
  <Modal on:close={() => (showModal = false)} closeable={false} maxWidth="max-w-3xl">
    {#if selected.table == 'sales'}
      <Showsale sale={selected} on:close={() => (showModal = false)} />
    {/if}
    {#if selected.table == 'keepings'}
      <Showkeeping keeping={selected} on:close={() => (showModal = false)} />
    {/if}
    {#if selected.table == 'payments'}
      <Showpayment payment={selected} on:close={() => (showModal = false)} />
    {/if}
  </Modal>
{/if}

{#if form}
  <Modal on:close={() => (form = false)} closeable={false} maxWidth="max-w-3xl">
    <div class="print:hidden flex items-start justify-between -mx-6 -mt-6 mb-4 px-4 py-5 sm:px-6 border-b dark:border-dark-700">
      <div>
        <h3 class="text-lg leading-6 font-medium">{$_('Report Form')}</h3>
        <p class="mt-1 max-w-2xl text-sm text-dark-500 dark:text-dark-400">{$_('Please fill the form to customize report.')}</p>
      </div>

      <button
        type="button"
        on:click={() => (form = false)}
        class="print:hidden bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
      >
        <span class="sr-only">{$_('Close')}</span>
        <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
    <div class="relative z-30">
      <ReportForm
        report="customer"
        form={form_data}
        customers={customers}
        on:update={e => formUpdated(e)}
        on:close={() => (form = false)}
      />
    </div>
  </Modal>
{/if}
