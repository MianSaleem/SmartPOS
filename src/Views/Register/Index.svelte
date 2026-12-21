<script lang="ts">
import dayjs from 'dayjs';
import { _ } from '@app/i18n';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { AppUser } from '@stores/AppUser';
import Loading from '@shared/Loading.svelte';
import { _page, _state } from '@stores/AppState';
import { format_datetime, format_number } from '@helpers/helpers';
import OpenRegister from './OpenRegister.svelte';
import CloseRegister from './CloseRegister.svelte';
import Pagination from '@shared/Pagination.svelte';
import ListSearch from '@shared/ListSearch.svelte';
import { notifications } from '@stores/Notifications';
import { _register, _open_register } from '@stores/Register';

let page = 1;
let search = '';
let loading = false;
let showModal = false;
let previous_page = '';
let showFilters = false;
let registers: any[] = [];
let showOpenModal = false;
let showCloseModal = false;
let selectedRegister: any = null;
let data = { total_rows: 0, offset: 0, rows: [] };
let dateTo = dayjs().add(1, 'day').format('YYYY-MM-DD');
let dateFrom = dayjs().subtract(30, 'days').format('YYYY-MM-DD');

onMount(async () => {
  await loadRegisters();
  await checkOpenRegister();
  loading = false;
});

function changePage(p) {
  page = Number(p.detail);
  loadRegisters();
}

function onSearch() {
  page = 1;
  loadRegisters();
}

async function loadRegisters() {
  // try {
  //   registers = await _register.$getFrom(dateFrom, dateTo);
  // } catch (error) {
  //   console.error('Error loading registers:', error);
  //   notifications.error($_('Failed to load registers'));
  // }
  loading = true;
  data = await _register.$list(page, search).catch(error => {
    console.log('Error loading registers:', error);
    notifications.error($_('Failed to load registers'));
    return { total_rows: 0, offset: 0, rows: [] };
  });
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

async function checkOpenRegister() {
  try {
    const openRegister = await _register.$getOpen();
    if (openRegister) {
      _open_register.set(openRegister);
    }
  } catch (error) {
    console.error('Error checking open register:', error);
  }
}

function handleOpenRegister() {
  if ($_open_register) {
    notifications.warning($_('A register is already open. Please close it first.'));
    return;
  }
  showOpenModal = true;
}

function handleCloseRegister(register) {
  selectedRegister = register;
  showCloseModal = true;
}

async function onRegisterOpened() {
  showOpenModal = false;
  await loadRegisters();
  await checkOpenRegister();
}

async function onRegisterClosed() {
  showCloseModal = false;
  selectedRegister = null;
  await loadRegisters();
  await checkOpenRegister();
}

async function filterRegisters() {
  loading = true;
  await loadRegisters();
  loading = false;
}

function getStatusColor(status) {
  return status === 'Open'
    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    : 'bg-dark-100 text-dark-800 dark:bg-dark-800 dark:text-dark-200';
}
</script>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="text-lg leading-6 font-medium sm:truncate">{$_('Registers')}</h1>
      <!-- {#if $_open_register}
        <div class="mt-4 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-400 p-4">
          <div class="flex">
            <div class="shrink-0">
              <svg class="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fill-rule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clip-rule="evenodd"></path>
              </svg>
            </div>
            <div class="ml-3 flex-1">
              <p class="text-sm text-green-700 dark:text-green-200">
                {$_('Register is currently open')} -
                {$_('Opened at')}: {dayjs($_open_register.opened_at).format('DD/MM/YYYY HH:mm')} -
                {$_('Opening Cash')}: {format_number($_open_register.cash_in_hand)}
              </p>
            </div>
          </div>
        </div>
      {/if} -->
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
        <!-- {#if $_state.db_mode == 'local'}
          {#if $_open_register}
            <button
              on:click="{() => handleCloseRegister($_open_register)}"
              class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-xs text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-red-500">
              <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
              {$_('Close Register')}
            </button>
          {:else}
            <button
              on:click="{handleOpenRegister}"
              class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-xs text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
              <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
              </svg>
              {$_('Open Register')}
            </button>
          {/if}
        {/if} -->
        {#if showFilters}
          <div class="dark:bg-dark-800 mb-6 rounded-lg bg-white p-4 shadow-sm">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label for="dateFrom" class="text-dark-700 dark:text-dark-300 mb-1 block text-sm font-medium">
                  {$_('From Date')}
                </label>
                <input
                  id="dateFrom"
                  type="date"
                  bind:value={dateFrom}
                  on:change={filterRegisters}
                  class="border-dark-300 dark:border-dark-600 focus:ring-primary-500 dark:bg-dark-700 w-full rounded-md border px-3 py-2 focus:ring-2 focus:outline-hidden dark:text-white"
                />
              </div>
              <div>
                <label for="dateTo" class="text-dark-700 dark:text-dark-300 mb-1 block text-sm font-medium">
                  {$_('To Date')}
                </label>
                <input
                  id="dateTo"
                  type="date"
                  bind:value={dateTo}
                  on:change={filterRegisters}
                  class="border-dark-300 dark:border-dark-600 focus:ring-primary-500 dark:bg-dark-700 w-full rounded-md border px-3 py-2 focus:ring-2 focus:outline-hidden dark:text-white"
                />
              </div>
              <div class="flex items-end">
                <button
                  on:click={filterRegisters}
                  class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-500 w-full rounded-md px-4 py-2 text-white focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
                >
                  {$_('Filter')}
                </button>
              </div>
            </div>
          </div>
        {/if}
        <!-- <button on:click="{() => (showModal = true)}" type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
          {$_('Create')}
        </button> -->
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
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Opened At')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('Closed At')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right print:dark:bg-white"
              >
                {$_('User')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Opening Cash')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Total Sales')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
                {$_('Status')}
              </th>
              <th
                class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 border-b px-6 py-3 text-center text-xs font-medium tracking-wider uppercase print:dark:bg-white"
              >
              </th>
            </tr>
          </thead>
          <tbody class="dark:bg-dark-800 divide-dark-100 dark:divide-dark-700 divide-y bg-white print:dark:bg-white">
            {#if data.rows && data.rows.length}
              {#each data.rows as register}
                <tr>
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    {format_datetime(register.opened_at)}
                  </td>
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    {register.closed_at ? format_datetime(register.closed_at) : ''}
                  </td>
                  <td class="max-w-xs px-6 py-3 text-sm whitespace-nowrap">
                    {register.user?.name || register.user || ''}
                  </td>
                  <td class="max-w-xs px-6 py-3 text-right text-sm whitespace-nowrap">
                    {format_number(register.cash_in_hand)}
                  </td>
                  <td class="max-w-xs px-6 py-3 text-right text-sm whitespace-nowrap">
                    <button type="button" on:click={() => handleCloseRegister(register)} class="link ltr:text-left rtl:text-right">
                      {register.total ? format_number(register.total) : ''}
                    </button>
                  </td>
                  <td class="px-6 py-1 align-middle whitespace-nowrap">
                    <div class="inline-flex rounded-full px-2 text-xs leading-5 font-semibold {getStatusColor(register.status)}">
                      {$_(register.status)}
                    </div>
                  </td>
                  <td class="px-6 py-2 text-right text-sm font-medium whitespace-nowrap">
                    {#if register.status === 'Open'}
                      <button
                        on:click={() => handleCloseRegister(register)}
                        class="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                      >
                        {$_('Close')}
                      </button>
                    {/if}
                  </td>
                </tr>
              {/each}
            {:else}
              <tr>
                <td colspan="7" class="text-dark-500 dark:text-dark-400 dark:text-dark-400 px-6 py-4 text-center text-sm">
                  {$_('No registers found')}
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

<!-- Modals -->
{#if showOpenModal}
  <OpenRegister on:opened={onRegisterOpened} on:close={() => (showOpenModal = false)} />
{/if}

{#if showCloseModal && selectedRegister}
  <CloseRegister register={selectedRegister} on:closed={onRegisterClosed} on:close={() => (showCloseModal = false)} />
{/if}
