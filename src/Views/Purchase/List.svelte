<script lang="ts">
import { rowClick } from '@helpers/rowClick';
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { link, pop, location, querystring, push } from '@helpers/router';

import { _ } from '@app/i18n';
import Show from './Show.svelte';
import PaymentShow from '@views/Payment/Show.svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { Purchase } from '@models/Purchase';
import Loading from '@shared/Loading.svelte';
import { _purchase } from '@stores/Purchase';
import { _payment } from '@stores/Payment';
import { _supplier } from '@stores/Supplier';
import Pagination from '@shared/Pagination.svelte';
import ListSearch from '@shared/ListSearch.svelte';
import { purchase_balance, syncProductQuantity } from '@helpers/Order';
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
let selectedPayment = null;
let showPaymentModal = false;
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if (showModal || showPaymentModal) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
  if ($querystring) {
    let parsed = parse($querystring);
    page = parsed && parsed.page ? Number(parsed.page) : 1;
    if (parsed.show && $location.includes('purchases')) {
      showModal = true;
    }
    status = parsed.status || null;
  } else {
    status = false;
  }
  getPurchases();
}

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
  getPurchases();
});

function changePage(p) {
  page = Number(p.detail);
  getPurchases();
}

function showPurchase(s) {
  selected = { ...s };
  showModal = true;
}

function editPurchase(s) {
  push('/purchases/edit/' + s.id);
}

async function addPayment(p) {
  const due = purchase_balance(p);
  if (due > 0) {
    push(`/payments?add=yes&type=Supplier&supplier=${p.supplier?.id || p.supplier}&purchase=${p.id}&amount=${due}`);
  } else {
    // Already paid: show the payment detail instead of the payment form.
    const payment = await _payment.$getByPurchase(p.id);
    if (payment) {
      selectedPayment = payment;
      showPaymentModal = true;
    } else {
      notifications.info($_('The purchase is already paid.'));
    }
  }
}

function hideShowModal() {
  selected = new Purchase();
  showModal = false;
}

async function deletePurchase(purchase) {
  if ($AppUser.admin) {
    const res = await _purchase.$delete(purchase);
    if (res.deleted) {
      if (purchase.status == 'Completed') {
        await syncProductQuantity(purchase, 'purchase', true);
        let supplierId = purchase.supplier?.id || purchase.supplier;
        await updateProductsTrail(purchase.items, 'withdraw', 'purchase', purchase.id, 'Purchase Deleted');
        await _supplier.$updateBalance(supplierId, purchase.grand_total, true, 'purchase', purchase.id, 'Purchase Deleted');
      }
      getPurchases();
      notifications.success($_('Success!'), $_('Purchase has been deleted.'));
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
  getPurchases();
}

async function getPurchases() {
  loading = true;
  data = await _purchase.$list(page, $AppUser, status, search);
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
  <title>{selected && selected.reference ? $_('Purchase') + ' ' + selected.reference : $_('Purchases')} - {window.app_title}</title>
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
        {$_('Purchases')}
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
        <a use:link href="/purchases/import" class="order-0 btn-secondary sm:order-1 sm:ml-3"> {$_('Import')} </a>
      {/if} -->
      <a use:link href="/purchases/add" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </a>
    </div>
  </div>

  <div id="listings" class="flex-1 {$_showingDropdown.showing ? '' : 'overflow-x-auto'}">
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
                {$_('Purchase')}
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
                  use:rowClick={() => showPurchase(row)}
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
                      <button type="button" class="link ltr:text-left rtl:text-right" on:click="{() => showPurchase(row)}">
                        {row.reference || ''}
                      </button>
                    </div>
                  </td> -->
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-left rtl:text-right ">
                    <div>{$_(row.status)}</div>
                  </td> -->
                  <td class="px-6 py-3 text-sm whitespace-nowrap ltr:text-left rtl:text-right">
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Status')}:</span> {$_(row.status)}</div>
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Supplier')}:</span> {row.supplier?.name || ''}</div>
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
                      {format_currency(purchase_balance(row))}
                    </div>
                  </td>
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-right rtl:text-left ">
                    {format_currency(row.grand_total) || ''}
                  </td> -->
                  <td data-no-row-click class="w-16 ltr:pr-6 rtl:pl-6 print:hidden print:dark:hidden">
                    <ActionsDropdown
                      data={row}
                      showData={showPurchase}
                      editData={editPurchase}
                      addPayment={addPayment}
                      deleteData={deletePurchase}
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
    <Show purchase={selected} on:close={hideShowModal} />
  </Modal>
{/if}

{#if showPaymentModal}
  <Modal on:close={() => (showPaymentModal = false)} closeable={false} maxWidth="max-w-3xl">
    <PaymentShow payment={selectedPayment} on:close={() => (showPaymentModal = false)} />
  </Modal>
{/if}
