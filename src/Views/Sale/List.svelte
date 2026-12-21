<script lang="ts">
import { rowClick } from '@helpers/rowClick';
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { link, location, querystring, push } from '@helpers/router';

import { _ } from '@app/i18n';
import Show from './Show.svelte';
import { Sale } from '@models/Sale';
import { _sale } from '@stores/Sale';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { _customer } from '@stores/Customer';
import Loading from '@shared/Loading.svelte';
import Receipt from '@views/POS/Receipt.svelte';
import Pagination from '@shared/Pagination.svelte';
import ListSearch from '@shared/ListSearch.svelte';
import { sale_balance, syncProductQuantity } from '@helpers/Order';
import { notifications } from '@stores/Notifications';
import { _state, _showingDropdown } from '@stores/AppState';
import ActionsDropdown from '@shared/ActionsDropdown.svelte';
import { format_currency, format_date, format_datetime, updateProductsTrail } from '@helpers/helpers';

let page = 1;
let search = '';
let status = null;
let loading = true;
let selected = null;
let showModal = false;
let showReceipt = false;
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if (showModal) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
  if ($querystring) {
    let parsed = parse($querystring);
    page = parsed && parsed.page ? Number(parsed.page) : 1;
    if (parsed.show && $location.includes('sales')) {
      showModal = true;
    }
    status = parsed.status || false;
  } else {
    status = false;
  }
  getSales();
}

onMount(() => {
  getSales();
});

function changePage(p) {
  page = Number(p.detail);
  getSales();
}

function showSale(s) {
  selected = { ...s };
  showModal = true;
}

function setReceipt(s) {
  selected = { ...s };
  showReceipt = true;
}

function editSale(s) {
  push('/sales/edit/' + s.id);
}

function addPayment(s) {
  const due = sale_balance(s);
  if (due > 0) {
    push(`/payments?add=yes&type=Customer&customer=${s.customer?.id || s.customer}&sale=${s.id}&amount=${due}`);
  } else {
    notifications.info($_('The sale is already paid.'));
  }
}

function hideShowModal() {
  selected = new Sale();
  showModal = false;
}

async function deleteSale(sale) {
  if ($AppUser.admin) {
    const res = await _sale.$delete(sale);
    if (res.deleted) {
      if (sale.status == 'Completed') {
        await syncProductQuantity(sale, 'sale', true);
        let customerId = sale.customer?.id || sale.customer;
        await updateProductsTrail(sale.items, 'deposit', 'sale', sale.id, 'Sale Deleted');
        await _customer.$updateBalance(customerId, sale.grand_total, true, 'sale', sale.id, 'Sale Deleted');
      }
      getSales();
      notifications.success($_('Success!'), $_('Sale has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

function onSearch() {
  page = 1;
  getSales();
}

async function getSales() {
  loading = true;
  data = await _sale.$list(page, $AppUser, status, search);
  // data.rows = data.rows.map(r => ({ ...r.doc.data, id: r.doc._id }));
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
  <title>{selected && selected.reference ? $_('Sale') + ' ' + selected.reference : $_('Sales')} - {window.app_title}</title>
</svelte:head>

<div
  in:fly|global={{ duration: 200, y: 25, delay: 100 }}
  out:fly|global={{ duration: 100, y: 25 }}
  class={$_showingDropdown.showing ? 'page-height' : 'page'}
  id="page"
>
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="text-lg leading-6 font-medium sm:truncate">
        {$_('Sales')}
        {#if status}
          ({$_('Pending')})
        {/if}
      </h1>
    </div>
    <div class="w-36 shrink-0 sm:w-48 lg:w-64 print:hidden print:dark:hidden">
      <ListSearch bind:value={search} on:search={onSearch} />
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
      <!-- {#if $_state?.active}
        <a use:link href="/sales/import" class="order-0 btn-secondary sm:order-1 sm:ml-3"> {$_('Import')} </a>
      {/if} -->
      <a use:link href="/sales/add" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </a>
    </div>
  </div>

  <div id="listings" class="flex-1 {$_showingDropdown.showing ? '' : 'overflow-x-auto'}">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="border-dark-200 dark:border-dark-700 z-20 inline-block min-w-full border-b align-middle">
        <table class="min-w-full">
          <thead class="relative z-20">
            <tr class="">
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-80 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Sale')}
              </th>
              <!-- <th
                class="w-56 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider">
                {$_('Reference')}
              </th> -->
              <!-- <th
                class="w-32 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider">
                {$_('Status')}
              </th> -->
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-96 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Misc')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-56 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Amount')}
              </th>
              <!-- <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider">
                {$_('Total')}
              </th> -->
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-16 border-b py-3 pr-6 text-xs font-medium tracking-wider uppercase ltr:text-right rtl:text-left print:hidden print:dark:hidden print:dark:bg-white"
              ></th>
            </tr>
          </thead>
          <tbody class="dark:bg-dark-800 divide-dark-100 dark:divide-dark-700 divide-y bg-white print:dark:bg-white">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr
                  use:rowClick={() => showSale(row)}
                  class="hover:bg-dark-50 dark:hover:bg-dark-700/50 focus-visible:bg-dark-50 dark:focus-visible:bg-dark-700/50 cursor-pointer focus:outline-hidden"
                >
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Date')}:</span> {format_date(row.date) || ''}</div>
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Created at')}:</span>
                      {format_datetime(row.created_at) || ''}
                    </div>
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Reference')}:</span>
                      {row.reference || ''}
                    </div>
                  </td>
                  <!-- <td class="px-6 py-3 max-w-xs whitespace-nowrap text-sm">
                  <div class="flex items-center gap-2">
                    <button type="button" class="link ltr:text-left rtl:text-right" on:click="{() => showSale(row)}">
                      {row.reference || ''}
                    </button>
                  </div>
                </td> -->
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-left rtl:text-right ">
                  <div>{$_(row.status)}</div>
                </td> -->
                  <td class="px-6 py-3 text-sm whitespace-nowrap ltr:text-left rtl:text-right">
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Status')}:</span> {$_(row.status)}</div>
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Customer')}:</span> {row.customer?.name || ''}</div>
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Created by')}:</span> {row.user?.name || ''}</div>
                  </td>
                  <td class="px-6 py-3 text-right text-sm whitespace-nowrap">
                    {#if row.total_discount_amount}
                      <div>
                        <span class="text-dark-500 dark:text-dark-400">{$_('Discount')}:</span>
                        {format_currency(row.total_discount_amount)}
                      </div>
                    {/if}
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Tax')}:</span>
                      {format_currency(row.total_tax_amount) || ''}
                    </div>
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Total')}:</span>
                      <strong>{format_currency(row.grand_total) || ''}</strong>
                    </div>
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Balance Due')}:</span>
                      {format_currency(sale_balance(row))}
                    </div>
                  </td>
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-right rtl:text-left ">
                  {format_currency(row.grand_total) || ''}
                </td> -->
                  <td data-no-row-click class="w-16 ltr:pr-6 rtl:pl-6 print:hidden print:dark:hidden">
                    <ActionsDropdown
                      data={row}
                      showData={showSale}
                      editData={editSale}
                      receipt={setReceipt}
                      addPayment={addPayment}
                      deleteData={deleteSale}
                    />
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

{#if showModal}
  <Modal on:close={() => (showModal = false)} closeable={false} maxWidth="max-w-3xl">
    <Show sale={selected} on:close={hideShowModal} />
  </Modal>
{/if}

{#if showReceipt}
  <Modal on:close={() => (showReceipt = false)} closeable={false} maxWidth="max-w-sm">
    <Receipt type="Receipt" print_order={selected} on:close={() => (showReceipt = false)} />
  </Modal>
{/if}
