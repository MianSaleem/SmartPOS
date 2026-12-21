<script lang="ts">
import { rowClick } from '@helpers/rowClick';
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { link, location, querystring, push } from '@helpers/router';

import { _ } from '@app/i18n';
import Show from './Show.svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { Keeping } from '@models/Keeping';
import { _keeping } from '@stores/Keeping';
import { _customer } from '@stores/Customer';
import { _supplier } from '@stores/Supplier';
import Loading from '@shared/Loading.svelte';
import Pagination from '@shared/Pagination.svelte';
import ListSearch from '@shared/ListSearch.svelte';
import { notifications } from '@stores/Notifications';
import { _state, _showingDropdown } from '@stores/AppState';
import ActionsDropdown from '@shared/ActionsDropdown.svelte';
import { syncProductQuantityForKeeping } from '@helpers/Order';
import { format_number, format_date, format_datetime, updateProductsTrail } from '@helpers/helpers';

let page = 1;
let search = '';
let type = null;
let loading = true;
let selected = null;
let showModal = false;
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
    if (parsed.show && $location.includes('keepings')) {
      showModal = true;
    }
    type = parsed.type || false;
  } else {
    type = false;
  }
  getKeepings();
}

onMount(() => {
  getKeepings();
});

function changePage(p) {
  page = Number(p.detail);
  getKeepings();
}

function showKeeping(s) {
  selected = { ...s };
  showModal = true;
}

function editKeeping(s) {
  push('/keepings/edit/' + s.id);
}

function hideShowModal() {
  selected = new Keeping();
  showModal = false;
}

async function deleteKeeping(keeping) {
  if ($AppUser.admin) {
    const res = await _keeping.$delete(keeping);
    if (res.deleted) {
      let shouldAdd = keeping.type == 'Return Sale' || keeping.type == 'Found Unknown';
      await syncProductQuantityForKeeping(keeping, shouldAdd, true);
      if (keeping.type == 'Return Sale') {
        let customerId = keeping.customer?.id || keeping.customer;
        await _customer.$updateBalance(customerId, keeping.grand_total, false, 'keeping', keeping.id, 'Deleting Keeping Return Sale');
        await updateProductsTrail(keeping.items, 'withdraw', 'keeping', keeping.id, 'Deleting Keeping Return Sale');
      } else if (keeping.type == 'Return Purchase') {
        let supplierId = keeping.supplier?.id || keeping.supplier;
        await _supplier.$updateBalance(supplierId, keeping.grand_total, false, 'keeping', keeping.id, 'Deleting Keeping Return Purchase');
        await updateProductsTrail(keeping.items, 'deposit', 'keeping', keeping.id, 'Deleting Keeping Return Purchase');
      } else if (keeping.type == 'Damage Stock') {
        await updateProductsTrail(keeping.items, 'deposit', 'keeping', keeping.id, 'Deleting Keeping Damage Stock');
      } else if (keeping.type == 'Expired Stock') {
        await updateProductsTrail(keeping.items, 'deposit', 'keeping', keeping.id, 'Deleting Keeping Expired Stock');
      } else if (keeping.type == 'Found Unknown') {
        await updateProductsTrail(keeping.items, 'withdraw', 'keeping', keeping.id, 'Deleting Keeping Found Unknown');
      }
      getKeepings();
      notifications.success($_('Success!'), $_('Keeping has been deleted.'));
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
  getKeepings();
}

async function getKeepings() {
  loading = true;
  data = await _keeping.$list(page, $AppUser, type, search);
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
  <title>{selected && selected.reference ? $_('Keeping') + ' ' + selected.reference : $_('House Keepings')} - {window.app_title}</title>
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
        {$_('House Keepings')}
        {#if type}
          ({$_(type)})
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
        <a use:link href="/keepings/import" class="order-0 btn-secondary sm:order-1 sm:ml-3"> {$_('Import')} </a>
      {/if} -->
      <a use:link href="/keepings/add" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </a>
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
                {$_('Keeping')}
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
                  use:rowClick={() => showKeeping(row)}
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
                    <button type="button" class="link ltr:text-left rtl:text-right" on:click="{() => showKeeping(row)}">
                      {row.reference || ''}
                    </button>
                  </div>
                </td> -->
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-left rtl:text-right ">
                  <div>{$_(row.status)}</div>
                </td> -->
                  <td class="px-6 py-3 text-sm whitespace-nowrap ltr:text-left rtl:text-right">
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Type')}:</span> {$_(row.type)}</div>
                    {#if row.type == 'Return Sale'}
                      <div><span class="text-dark-500 dark:text-dark-400">{$_('Customer')}:</span> {row.customer?.name || ''}</div>
                    {:else if row.type == 'Return Purchase'}
                      <div><span class="text-dark-500 dark:text-dark-400">{$_('Supplier')}:</span> {row.supplier?.name || ''}</div>
                    {/if}
                    <div><span class="text-dark-500 dark:text-dark-400">{$_('Created by')}:</span> {row.user?.name || ''}</div>
                  </td>
                  <td class="px-6 py-3 text-right text-sm whitespace-nowrap">
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Tax')}:</span>
                      {format_number(row.total_tax_amount) || ''}
                    </div>
                    <div>
                      <span class="text-dark-500 dark:text-dark-400">{$_('Total')}:</span>
                      <strong>{format_number(row.grand_total) || ''}</strong>
                    </div>
                  </td>
                  <!-- <td class="px-6 py-3 whitespace-nowrap text-sm ltr:text-right rtl:text-left ">
                  {format_number(row.grand_total) || ''}
                </td> -->
                  <td data-no-row-click class="w-16 ltr:pr-6 rtl:pl-6 print:hidden print:dark:hidden">
                    <ActionsDropdown data={row} showData={showKeeping} editData={editKeeping} deleteData={deleteKeeping} />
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
    <Show keeping={selected} on:close={hideShowModal} />
  </Modal>
{/if}
