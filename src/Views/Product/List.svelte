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
import ListSearch from '@shared/ListSearch.svelte';
import { notifications } from '@stores/Notifications';
import { format_number, format_quantity } from '@helpers/helpers';

let page = 1;
let search = '';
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

function onSearch() {
  page = 1;
  getProducts();
}

async function getProducts() {
  loading = true;
  if (alerts) {
    data = await _product.$getLowStock(false, search, page);
  } else {
    data = await _product.$list(page, search);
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
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="flex items-center text-lg leading-6 font-medium sm:truncate">
        {$_('Products')}
        {#if alerts}
          <span class="ml-2 flex items-center">
            ({$_('Low Stock')})
          </span>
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
      {#if $AppUser.admin || $AppUser.manager}
        {#if $_state.db_mode == 'local'}
          <a use:link href="/products/import" class="btn-secondary order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Import')} </a>
        {/if}
        <a use:link href="/products/add" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </a>
        <!-- <button on:click="{() => (showForm = true)}" type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </button> -->
      {/if}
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
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-56 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Name')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-36 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Quantity')}
              </th>
              {#if $AppUser.admin || $AppUser.manager}
                <th
                  class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-36 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
                >
                  {$_('Cost')}
                </th>
              {/if}
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-36 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Price')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 min-w-[250px] border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Relations')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-16 border-b py-3 pr-6 text-xs font-medium tracking-wider uppercase ltr:text-right rtl:text-left print:dark:bg-white"
              ></th>
            </tr>
          </thead>
          <tbody class="dark:bg-dark-800 divide-dark-100 dark:divide-dark-700 divide-y bg-white print:dark:bg-white">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr
                  use:rowClick={() => showProduct(row)}
                  class="hover:bg-dark-50 dark:hover:bg-dark-700/50 focus-visible:bg-dark-50 dark:focus-visible:bg-dark-700/50 cursor-pointer focus:outline-hidden"
                >
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    <div class="flex items-center gap-2">
                      {#if row?.photo}
                        <div class="flex h-16 w-16 items-center justify-start overflow-hidden rounded-md">
                          <img src={URL.createObjectURL(row.photo)} alt={row.code} class="rounded-md" />
                        </div>
                      {/if}
                      <div>
                        {row.name || ''}
                        <span
                          class="bg-primary-100 text-primary-800 inline-flex items-center rounded-full px-2 py-px text-xs font-medium uppercase ltr:ml-1 rtl:mr-1"
                        >
                          {row.type.substr(0, 2)}
                        </span>
                        <div>{row.code || ''} ({row.symbology || ''})</div>
                        <div>{row.alt_name || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td class="px-6 py-3 text-right text-sm">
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
                    <td class="px-6 py-3 text-right text-sm">
                      {format_number(row.cost) || ''}
                    </td>
                  {/if}
                  <td class="px-6 py-3 text-right text-sm">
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
                  <td data-no-row-click class="w-16 ltr:pr-6 rtl:pl-6 print:hidden print:dark:hidden">
                    <!-- showData="{showProduct}" -->
                    <Actions data={row} editData={editProduct} trail={viewTrailProduct} deleteData={deleteProduct} />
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
