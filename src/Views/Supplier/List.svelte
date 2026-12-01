<script lang="ts">
import { rowClick } from '@helpers/rowClick';
import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { location, pop, push, querystring, replace, link } from '@helpers/router';

import { _ } from '@app/i18n';
import Form from './Form.svelte';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { Supplier } from '@models/Supplier';
import Actions from '@shared/Actions.svelte';
import Loading from '@shared/Loading.svelte';
import { _supplier } from '@stores/Supplier';
import { _page, _state } from '@stores/AppState';
import { format_number } from '@helpers/helpers';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';

let page = 1;
let loading = true;
let showModal = false;
let previous_page = '';
let supplier: Supplier = new Supplier();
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
    if (parsed.add && $location.includes('suppliers')) {
      showModal = true;
      previous_page = $_page.previous;
    }
  }
}

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
  getSuppliers();
});

function changePage(p) {
  page = Number(p.detail);
  getSuppliers();
}

function editSupplier(s) {
  supplier = s;
  showModal = true;
}

function closeModal() {
  supplier = new Supplier();
  showModal = false;
  // replace('/suppliers');
  if (previous_page) {
    console.log(previous_page);
    push(previous_page);
  } else {
    setTimeout(() => {
      replace('/suppliers');
    }, 200);
  }
}

async function deleteSupplier(supplier) {
  if ($AppUser.admin) {
    const res = await _supplier.$delete(supplier);
    if (res.deleted) {
      getSuppliers();
      notifications.success($_('Success!'), $_('Supplier has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

async function getSuppliers() {
  loading = true;
  data = await _supplier.$list(page);
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Suppliers')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Suppliers')}</h1>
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
      {#if ($AppUser.admin || $AppUser.manager) && $_state.db_mode == 'local'}
        <a use:link href="/suppliers/import" class="order-0 btn-secondary sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Import')} </a>
      {/if}
      <button on:click={() => (showModal = true)} type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
        {$_('Create')}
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
                class="w-64 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Supplier')}
              </th>
              <th
                class="w-40 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white text-center text-xs font-medium uppercase tracking-wider"
              >
                {$_('Balance')}
              </th>
              <th
                class="w-64 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Contact')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Address')}
              </th>
              <th
                class="pr-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:hidden print:dark:hidden ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider w-16"
              ></th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr
                  use:rowClick={() => push(`/reports/suppliers?supplier_id=${row.id}`)}
                  class="cursor-pointer hover:bg-dark-50 dark:hover:bg-dark-700/50 focus:outline-hidden focus-visible:bg-dark-50 dark:focus-visible:bg-dark-700/50"
                >
                  <td class="px-6 py-3 max-w-xs text-sm">
                    <div>{row.name || ''}</div>
                    <span class="font-bold">{row.company || ''}</span>
                  </td>
                  <td class="px-6 py-3 max-w-40 text-sm text-right">
                    {#if row.account}
                      <!-- {JSON.stringify(row.account)} -->
                      {#if row.account.balance == 0}
                        <span class="text-dark-500 dark:text-dark-400">{$_('Due')}:</span>
                        <strong>{format_number(row.account.balance)}</strong>
                      {:else if row.account.balance > 0}
                        <span class="text-dark-500 dark:text-dark-400">{$_('Due')}:</span>
                        <a class="font-bold" use:link href={`/payments?add=yes&type=Supplier&supplier=${row.id}`}>
                          {format_number(row.account.balance)}
                        </a>
                      {:else}
                        <span class="text-dark-500 dark:text-dark-400">{$_('Adv.')}:</span>
                        <strong>{format_number(0 - row.account.balance)}</strong>
                      {/if}
                    {/if}
                    <!-- {#if row.balance}
                      {#if row.balance > 0}
                        <span class="text-dark-500 dark:text-dark-400">{$_('Due')}:</span>
                        <a class="font-bold" use:link href="{`/payments?add=yes&type=Supplier&supplier=${row.id}`}"
                          >{format_number(row.balance)}</a>
                      {:else}
                        <span class="text-dark-500 dark:text-dark-400">{$_('Adv.')}:</span> <strong>{format_number(row.balance)}</strong>
                      {/if}
                    {/if} -->
                  </td>
                  <td class="px-6 py-3 text-sm">
                    {row.phone || ''} <br />
                    {row.email || ''}
                  </td>
                  <td class="px-6 py-3 text-sm">
                    {row.address || ''}
                    {row.state_name || ''}
                    {row.country_name || ''}
                  </td>
                  <td data-no-row-click class="ltr:pr-6 rtl:pl-6 w-16 print:hidden print:dark:hidden">
                    <Actions data={row} edit={true} editData={editSupplier} deleteData={deleteSupplier} />
                    <!-- <div class="flex items-center">
                      <button
                        type="button"
                        on:click="{() => editSupplier(row)}"
                        class="rounded-l px-2 py-1 text-yellow-600 bg-yellow-100 hover:bg-yellow-200 focus:z-10">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z"></path>
                          <path
                            fill-rule="evenodd"
                            d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                            clip-rule="evenodd"></path>
                        </svg>
                      </button>
                      <Confirm confirmText="Yes, delete" cancelText="No" let:confirm="{confirmThis}">
                        <button
                          type="button"
                          on:click="{() => confirmThis(deleteSupplier, row)}"
                          class="rounded-r px-2 py-1 text-error-600 bg-error-100 hover:bg-error-200 focus:z-10">
                          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                              fill-rule="evenodd"
                              d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                              clip-rule="evenodd"></path>
                          </svg>
                        </button>
                        <span slot="title">{$_('Delete supplier?')}</span>
                        <span slot="description"
                          >{$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the record?')}</span>
                      </Confirm>
                    </div> -->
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

{#if showModal}
  <Modal on:close={() => (showModal = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <Form supplier={supplier} on:done={() => getSuppliers()} on:close={() => closeModal()} />
  </Modal>
{/if}
