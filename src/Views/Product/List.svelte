<script lang="ts">
import { rowClick } from '@helpers/rowClick';
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { link, push, location, querystring, replace } from '@helpers/router';

import { _ } from '@app/i18n';
import Show from './Show.svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { Product } from '@models/Product';
import { _state } from '@stores/AppState';
import FormModal from './FormModal.svelte';
import { _product } from '@stores/Product';
import Actions from '@shared/Actions.svelte';
import Loading from '@shared/Loading.svelte';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';
import { format_number, format_quantity } from '@helpers/helpers';

let page = 1;
let alerts = false;
let loading = true;
let showData = false;
let urlCreator = URL;
let showForm = false;
let product: Product = new Product();
let data = { total_rows: 0, offset: 0, rows: [] };

$: {
  if ($querystring) {
    let parsed = parse($querystring);
    page = parsed && parsed.page ? Number(parsed.page) : 1;
    if (parsed.add && $location.includes('products')) {
      showForm = true;
    }
    alerts = parsed.alerts || false;
  } else {
    alerts = false;
  }
  getProducts();
}

onMount(async () => {
  await getProducts();
  urlCreator = window.URL || window.webkitURL;
  // let low = await _product.$getLowStock(true);
});

function changePage(p) {
  page = Number(p.detail);
  getProducts();
}

function editProduct(s) {
  // product = { ...s };
  // showForm = true;
  push('/products/edit/' + s.id);
}

function viewTrailProduct(s) {
  push('/products/trail/' + s.id);
}

function showProduct(s) {
  product = { ...s };
  showData = true;
}

function closeModal() {
  product = new Product();
  showForm = false;
  replace('/products');
}

function hideShowModal() {
  product = new Product();
  showData = false;
}

async function deleteProduct(product) {
  if ($AppUser.admin) {
    const res = await _product.$delete(product);
    if (res.deleted) {
      getProducts();
      notifications.success($_('Success!'), $_('Product has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

async function getProducts() {
  loading = true;
  if (alerts) {
    data = await _product.$getLowStock();
  } else {
    data = await _product.$list(page);
  }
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
  <title>{alerts ? $_('Low Stock') : $_('Products')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0">
      <h1 class="text-lg font-medium leading-6 sm:truncate flex items-center">
        {$_('Products')}
        {#if alerts}
          <span class="flex items-center ml-2">
            ({$_('Low Stock')})
          </span>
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
      {#if $AppUser.admin || $AppUser.manager}
        {#if $_state.db_mode == 'local'}
          <a use:link href="/products/import" class="order-0 btn-secondary sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Import')} </a>
        {/if}
        <a use:link href="/products/add" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </a>
        <!-- <button on:click="{() => (showForm = true)}" type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </button> -->
      {/if}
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
                {$_('Name')}
              </th>
              <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider"
              >
                {$_('Quantity')}
              </th>
              {#if $AppUser.admin || $AppUser.manager}
                <th
                  class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider"
                >
                  {$_('Cost')}
                </th>
              {/if}
              <th
                class="w-36 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider"
              >
                {$_('Price')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider min-w-[250px]"
              >
                {$_('Relations')}
              </th>
              <th
                class="pr-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider w-16"
              ></th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr
                  use:rowClick={() => showProduct(row)}
                  class="cursor-pointer hover:bg-dark-50 dark:hover:bg-dark-700/50 focus:outline-hidden focus-visible:bg-dark-50 dark:focus-visible:bg-dark-700/50"
                >
                  <td class="px-6 py-3 max-w-xs whitespace-nowrap text-sm">
                    <div class="flex items-center gap-2">
                      {#if row?.photo}
                        <div class="h-16 w-16 rounded-md overflow-hidden flex items-center justify-start">
                          <img src={URL.createObjectURL(row.photo)} alt={row.code} class="rounded-md" />
                        </div>
                      {/if}
                      <div>
                        {row.name || ''}
                        <span
                          class="inline-flex items-center uppercase px-2 py-px ltr:ml-1 rtl:mr-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
                        >
                          {row.type.substr(0, 2)}
                        </span>
                        <div>{row.code || ''} ({row.symbology || ''})</div>
                        <div>{row.alt_name || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td class="px-6 py-3 text-sm text-right">
                    <!-- <strong>{format_quantity(row.quantity) || ''}</strong> -->
                    <strong>{format_quantity(row.trail.balance) || ''}</strong>
                    {#if row.alert_quantity}
                      <div>
                        <span class="text-dark-500 dark:text-dark-400">{$_('Alert on')}:</span>
                        {format_quantity(row.alert_quantity) || ''}
                      </div>
                    {/if}
                  </td>
                  {#if $AppUser.admin || $AppUser.manager}
                    <td class="px-6 py-3 text-sm text-right">
                      {format_number(row.cost) || ''}
                    </td>
                  {/if}
                  <td class="px-6 py-3 text-sm text-right">
                    {format_number(row.price) || ''}
                    {#if row.min_price}
                      <div><span class="text-dark-500 dark:text-dark-400">{$_('Min.')}:</span> {format_number(row.min_price) || ''}</div>
                    {/if}
                  </td>
                  <td class="px-6 py-3 text-sm">
                    {#if row.category}
                      <div>
                        <span class="text-dark-500 dark:text-dark-400">{$_('Category')}:</span>
                        {row.category.name}
                        {#if row.subcategory}
                          &middot;
                          {row.subcategory?.name || row.category.subcategories?.find(sc => sc.code == row.subcategory)?.name || ''}
                        {/if}
                      </div>
                    {/if}
                    {#if row.unit}
                      <div><span class="text-dark-500 dark:text-dark-400">{$_('Unit')}:</span> {row.unit.name}</div>
                    {/if}
                    {#if row.taxes && row.taxes.length}
                      <div>
                        <span class="text-dark-500 dark:text-dark-400">{$_('Taxes')}:</span>
                        {row.taxes?.map(t => t.name).join(', ') || ''}
                        {row.tax_method ? ' (' + $_(row.tax_method) + ')' : ''}
                      </div>
                    {/if}
                  </td>
                  <td data-no-row-click class="ltr:pr-6 rtl:pl-6 w-16 print:hidden print:dark:hidden">
                    <!-- showData="{showProduct}" -->
                    <Actions data={row} editData={editProduct} trail={viewTrailProduct} deleteData={deleteProduct} />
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

{#if showForm}
  <Modal on:close={() => (showForm = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <FormModal product={product} on:done={() => getProducts()} on:close={closeModal} />
  </Modal>
{/if}

{#if showData}
  <Modal on:close={() => (showData = false)} maxWidth="max-w-2xl">
    <Show product={product} on:close={hideShowModal} />
  </Modal>
{/if}
