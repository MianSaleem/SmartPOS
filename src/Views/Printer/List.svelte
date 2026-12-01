<script lang="ts">
// Tauri
import { invoke } from '@tauri-apps/api/core';
import { dataDir, join } from '@tauri-apps/api/path';
import { writeFile } from '@tauri-apps/plugin-fs';

import { parse } from 'qs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { location, querystring, push, replace } from '@helpers/router';

import { _ } from '@app/i18n';
import Form from './Form.svelte';
// import Table from '@helpers/Table';
import Modal from '@shared/Modal.svelte';
import { _page } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import { Printer } from '@models/Printer';
import { _printer } from '@stores/Printer';
import Actions from '@shared/Actions.svelte';
import Boolean from '@shared/Boolean.svelte';
import Loading from '@shared/Loading.svelte';
import { _app_settings } from '@stores/AppData';
import Pagination from '@shared/Pagination.svelte';
import { notifications } from '@stores/Notifications';
import { format_datetime, format_number, format_quantity, base64ToArrayBuffer, readFileAsync, padString } from '@helpers/helpers';

let page = 1;
let loading = true;
let printing = null;
let showModal = false;
let previous_page = '';
let printer: Printer = new Printer();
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
    if (parsed.add && $location.includes('printers')) {
      showModal = true;
      previous_page = $_page.previous;
    }
  }
}

onMount(() => {
  getPrinters();
});

async function testPrint(p) {
  let cpl = Number(p.chars_per_line) || 42;
  printing = p.id;
  let items = [
    { name: 'Test Item 1', qty: 2, price: 10, subtotal: 20 },
    { name: 'Test Item 2', qty: 3, price: 20, subtotal: 60 },
    { name: 'Test Item 3', qty: 4, price: 100, subtotal: 400 },
    { name: 'Test Item 4', qty: 5, price: 200, subtotal: 1000 },
  ];

  let totals = [
    { label: 'Total :', value: 1480 },
    { label: 'Paid :', value: 1480 },
    { label: 'Balance :', value: 0 },
  ];

  var item_text = '';
  var totals_text = '';
  items.forEach(function (item, index) {
    item_text += padString('#' + (index + 1), 5);
    item_text += padString(item.name, cpl - 5);
    item_text += '\n';
    item_text += padString('', 5) + padString(format_quantity(item.qty) + ' x ' + format_number(item.price), cpl / 2);
    item_text += padString(format_number(item.subtotal), cpl / 2 - 5, true);
    item_text += '\n';
  });

  totals.forEach(function (t) {
    totals_text += padString(t.label, cpl / 2, true);
    totals_text += padString(format_number(t.value), cpl / 2, true);
    totals_text += '\n';
  });

  // console.log(item_text);
  // console.log(totals_text);

  let ext = null;
  let logo = null;
  let contentBuffer = null;
  if ($_app_settings.logo) {
    try {
      ext = $_app_settings.logo.type.split('/').pop();
      logo = await join(await dataDir(), 'smartpos', 'logo.' + ext);
      contentBuffer = await readFileAsync($_app_settings.logo);
      contentBuffer = base64ToArrayBuffer(contentBuffer.toString().split(',').pop());
      await writeFile(logo, new Uint8Array(contentBuffer));
    } catch (e) {}
  }

  await invoke('print_json', {
    message: JSON.stringify({
      logo,
      logo_ext: ext,
      type: '',
      printer: p,
      data: {
        store_name: window.app_title,
        header: 'Test Print',
        info: `Id: 1001\nDate: ${format_datetime(new Date())}\nCustomer: Test customer\nUser: Test User`,
        items: item_text,
        totals: totals_text,
        footer: `Thank you for using ${window.app_title}\n`,
      },
    }),
  }).catch();
  printing = null;
}

function changePage(p) {
  page = Number(p.detail);
  getPrinters();
}

function editPrinter(s) {
  printer = s;
  showModal = true;
}

function closeModal() {
  printer = new Printer();
  showModal = false;
  // replace('/printers');
  if (previous_page) {
    console.log(previous_page);
    push(previous_page);
  } else {
    setTimeout(() => {
      replace('/printers');
    }, 200);
  }
}

async function deletePrinter(printer) {
  if ($AppUser.admin) {
    const res = await _printer.$delete(printer);
    if (res.deleted) {
      getPrinters();
      notifications.success($_('Success!'), $_('Printer has been deleted.'));
    } else {
      console.log(res);
      notifications.error($_('Error!'), res);
    }
  } else {
    notifications.error($_('Error!'), $_('You do not have permissions to delete.'));
  }
}

async function getPrinters() {
  loading = true;
  data = await _printer.$list(page);
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Printers')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Printers')}</h1>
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
        <button on:click={() => (showModal = true)} type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
          {$_('Create')}
        </button>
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
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Name')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Type')}
              </th>
              <th
                class="w-16 px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Default')}
              </th>
              <th
                class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
              >
                {$_('Encoding')}
              </th>
              <th
                class="pr-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium uppercase tracking-wider w-16"
              ></th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
            {#if data.rows && data.rows.length}
              {#each data.rows as row}
                <tr>
                  <td class="px-6 py-3 max-w-xs whitespace-nowrap text-sm">
                    {row.name || ''}
                  </td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm">
                    <div class="flex items-start gap-4">
                      {row.type || ''}
                      <div>
                        {#if row.type == 'Network'}
                          <span class="text-dark-500 dark:text-dark-400">[</span><code class="text-xs">
                            {row.ip_address || ''}<span class="text-dark-500 dark:text-dark-400">:</span>{row.port || ''}
                          </code><span class="text-dark-500 dark:text-dark-400">]</span>
                        {/if}
                        {#if row.type == 'Shared'}
                          <span class="text-dark-500 dark:text-dark-400">[</span><code class="text-xs">{row.shared_path || ''}</code><span
                            class="text-dark-500 dark:text-dark-400"
                          >
                            ]
                          </span>
                        {/if}
                      </div>
                    </div>
                  </td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm">
                    <div class="flex items-center justify-start gap-1 ltr:text-left rtl:text-right">
                      <div class="w-6"><Boolean value={row.order} /></div>
                      {$_('Order')}
                    </div>
                    <div class="flex items-center justify-start gap-1 ltr:text-left rtl:text-right">
                      <div class="w-6"><Boolean value={row.receipt} /></div>
                      {$_('Receipt')}
                    </div>
                  </td>
                  <td class="px-6 py-3 whitespace-nowrap text-sm">
                    <div class="flex items-start flex-col gap-1">
                      {#if row.chars_per_line}
                        <div class="inline-block">
                          <span class="text-dark-500 dark:text-dark-400">{$_('Line Length')}:</span>
                          {row.chars_per_line}
                        </div>
                      {/if}
                      {#if row.codepage}
                        <div class="inline-block">
                          <span class="text-dark-500 dark:text-dark-400">{$_('CodePage')}:</span>
                          {row.codepage}
                        </div>
                      {/if}
                      {#if row.encoding}
                        <div class="inline-block">
                          <span class="text-dark-500 dark:text-dark-400">{$_('Encoding')}:</span>
                          {row.encoding}
                        </div>
                      {/if}
                    </div>
                  </td>
                  <td class="ltr:pr-6 rtl:pl-6 w-16 print:hidden print:dark:hidden">
                    <div class="flex items-center gap-2">
                      <!-- <button
                        type="button"
                        on:click="{() => testPrint(row)}"
                        class="relative w-8 bg-dark-100 hover:bg-dark-200 dark:bg-dark-700 dark:hover:bg-dark-900 flex items-center justify-center px-2 py-1 rounded-sm">
                        {#if printing}
                          <div class="w-5 h-5"></div>
                          <Loading imageOnly size="absolute top-0 m-1 w-5 h-5" />
                        {:else}
                          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                              fill-rule="evenodd"
                              d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
                              clip-rule="evenodd"></path>
                          </svg>
                        {/if}
                      </button> -->
                      <Actions data={row} printing={printing} printData={testPrint} editData={editPrinter} deleteData={deletePrinter} />
                    </div>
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
    <Form printer={printer} on:done={() => getPrinters()} on:close={() => closeModal()} />
  </Modal>
{/if}
