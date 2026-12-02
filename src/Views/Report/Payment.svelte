<script lang="ts">
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { querystring } from '@helpers/router';

import { _ } from '@app/i18n';
import { _user } from '@stores/User';
import Modal from '@shared/Modal.svelte';
import Show from '../Payment/Show.svelte';
import { AppUser } from '@stores/AppUser';
import { _payment } from '@stores/Payment';
import { _customer } from '@stores/Customer';
import { _supplier } from '@stores/Supplier';
import Loading from '@shared/Loading.svelte';
import { _app_settings } from '@stores/AppData';
import ReportForm from '@shared/ReportForm.svelte';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';
import { format_number, format_date, format_datetime } from '@helpers/helpers';

let page = 1;
let users = [];
let form = false;
let show = false;
let customers = [];
let suppliers = [];
let loading = true;
let selected = null;
let form_data = {
  start_date: null,
  end_date: null,
  reference: null,
  status: null,
  method: null,
  user: null,
  customer: null,
  supplier: null,
};
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if (show || form) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
  if ($querystring) {
    let parsed = parse($querystring);
    form_data.end_date = parsed && parsed.end_date ? parsed.end_date : null;
    form_data.start_date = parsed && parsed.start_date ? parsed.start_date : null;
  }
}

onMount(async () => {
  users = await _user.$all();
  customers = await _customer.$all();
  suppliers = await _supplier.$all();
  getPayments();
});

function changePage(p) {
  page = Number(p.detail);
  getPayments();
}

function showform() {
  form = true;
}

function formUpdated(e) {
  form_data = e.detail;
  // console.log('formUpdated', form_data);
  form = false;
  getPayments();
}

function showPayment(p) {
  selected = { ...p };
  show = true;
}

async function getPayments() {
  loading = true;
  data = await _payment.$report(page, form_data);
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Payments Report')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="text-lg leading-6 font-medium sm:truncate">{$_('Payments Report')}</h1>
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <button
        type="button"
        on:click={() => print()}
        class="text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md px-2 py-1 focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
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
      <button on:click={() => showform()} class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
        {$_('Customize')}
      </button>
    </div>
  </div>

  <div id="listings" class="flex-1 overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="border-dark-200 dark:border-dark-700 inline-block min-w-full border-b align-middle">
        <table class="min-w-full">
          <thead class="relative z-20">
            <tr class="">
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-80 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Payment')}
              </th>
              <!-- <th
                class="w-56 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium  uppercase tracking-wider">
                {$_('Reference')}
              </th> -->
              <!-- <th
                class="w-28 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium  uppercase tracking-wider">
                {$_('Net Amount')}
              </th> -->
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-64 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Customer')}/{$_('Supplier')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-32 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Amount')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Note')}
              </th>
            </tr>
          </thead>
          <tbody class="dark:bg-dark-800 divide-dark-100 dark:divide-dark-700 divide-y bg-white print:dark:bg-white">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr>
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    <div><span class="text-dark-500 print:hidden">{$_('Date')}:</span> {format_date(row.date) || ''}</div>
                    <div>
                      <span class="text-dark-500 print:hidden">{$_('Created at')}:</span>
                      {format_datetime(row.created_at) || ''}
                    </div>
                    <div>
                      <span class="text-dark-500 print:hidden">{$_('Reference')}:</span>
                      <button type="button" class="link ltr:text-left rtl:text-right" on:click={() => showPayment(row)}>
                        {row.reference || ''}
                      </button>
                    </div>
                  </td>
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm">
                    {row.reference || ''}
                  </td> -->
                  <td class="px-6 py-3 text-sm">
                    <span class="text-dark-500 print:hidden">{$_(row.type)}:</span>
                    {row[row.type.toLowerCase()]?.name || ''}
                  </td>
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-right rtl:text-left ">
                    {format_number(row.tax_amount)}
                  </td> -->
                  <td class="px-6 py-3 text-right text-sm whitespace-nowrap">
                    {format_number(row.amount)}
                  </td>
                  <td class="truncate px-6 py-3 text-sm">
                    {row.note || ''}
                  </td>
                </tr>
              {/each}
            {:else}
              <tr>
                <td colspan="100" class="px-6 py-3 text-sm whitespace-nowrap">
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

{#if show}
  <Modal on:close={() => (show = false)} closeable={false} maxWidth="max-w-3xl">
    <Show payment={selected} on:close={() => (show = false)} />
  </Modal>
{/if}

{#if form}
  <Modal on:close={() => (form = false)} closeable={false} maxWidth="max-w-3xl">
    <div class="dark:border-dark-700 -mx-6 -mt-6 mb-4 flex items-start justify-between border-b px-4 py-5 sm:px-6 print:hidden">
      <div>
        <h3 class="text-lg leading-6 font-medium">{$_('Report Form')}</h3>
        <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">{$_('Please fill the form to customize report.')}</p>
      </div>

      <button
        type="button"
        on:click={() => (form = false)}
        class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
      >
        <span class="sr-only">{$_('Close')}</span>
        <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
    <div class="relative z-30">
      <ReportForm
        users={users}
        report="payment"
        form={form_data}
        customers={customers}
        suppliers={suppliers}
        on:update={e => formUpdated(e)}
        on:close={() => (form = false)}
      />
    </div>
  </Modal>
{/if}
