<script lang="ts">
import dayjs from 'dayjs';
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import SveltyPicker from 'svelty-picker';
import { link } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import { _user } from '@stores/User';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { _expense } from '@stores/Expense';
import { _keeping } from '@stores/Keeping';
import { _payment } from '@stores/Payment';
import Select from '@shared/Select.svelte';
import { _purchase } from '@stores/Purchase';
import Loading from '@shared/Loading.svelte';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { format_number, format_date, format_datetime } from '@helpers/helpers';

let users = [];
let data = null;
let user = null;
let form = false;
let sdate = null;
let edate = null;
let form_errors: {};
let loading = true;
let form_data = {
  start_date: null,
  end_date: null,
  user: null,
};

$: {
  if (form) {
    document.body.classList.add('modal-open');
  } else {
    document.body.classList.remove('modal-open');
  }
}

onMount(async () => {
  form_data.start_date = dayjs().subtract(30, 'day').toISOString();
  form_data.end_date = dayjs().toISOString();
  sdate = dayjs(form_data.start_date).format('YYYY-MM-DD');
  edate = dayjs(form_data.end_date).format('YYYY-MM-DD');
  users = await _user.$all();
  // user = users.find(u => u.id == form_data.user);
  getReport();
});

async function getReport() {
  form = false;
  loading = true;
  data = { sales: {}, expenses: {}, payments: {}, purchases: {} };
  data.sales = await _sale.$getTotal(sdate, edate, form_data.user);
  data.expenses = await _expense.$getTotal(sdate, edate, form_data.user);
  data.payments = await _payment.$getTotal(sdate, edate, form_data.user);
  data.purchases = await _purchase.$getTotal(sdate, edate, form_data.user);
  data.return_sales = await _keeping.$getTotal(sdate, edate, form_data.user, 'Return Sale');
  data.return_purchases = await _keeping.$getTotal(sdate, edate, form_data.user, 'Return Purchase');
  data.damage_stock = await _keeping.$getTotal(sdate, edate, form_data.user, 'Damage Stock');
  data.expired_stock = await _keeping.$getTotal(sdate, edate, form_data.user, 'Expired Stock');
  data.found_unknow = await _keeping.$getTotal(sdate, edate, form_data.user, 'Found Unknown');
  loading = false;
  loading = false;
  document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Tax & Total')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page">
  <div class="border-dark-200 dark:border-dark-700 block items-center justify-between border-b px-4 py-2 sm:flex sm:px-6">
    <div class="min-w-0 flex-1">
      <h1 class="text-lg leading-6 font-medium sm:truncate">
        {$_('Tax & Total')}
        <span class="text-base font-normal">({format_date(form_data.start_date)} - {format_date(form_data.end_date)})</span>
      </h1>
    </div>
    <div class="mt-2 ml-auto flex justify-center sm:mt-0 sm:ml-4 print:hidden print:dark:hidden">
      <button
        type="button"
        on:click={() => print()}
        class="text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden"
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
      <button on:click={() => (form = true)} class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3">
        {$_('Customize')}
      </button>
    </div>
  </div>

  <div id="listings" class="flex-1 overflow-x-auto">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <ul class="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-2">
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Sales')}
              use:link
              href="/reports/sales?start_date={sdate}&end_date={edate}"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-indigo-500"
            >
              <svg
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/sales?start_date={sdate}&end_date={edate}">{$_('Sales')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.sales.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.sales.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Purchases')}
              use:link
              href="/reports/purchases?start_date={sdate}&end_date={edate}"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-yellow-500"
            >
              <svg
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/purchases?start_date={sdate}&end_date={edate}">{$_('Purchases')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.purchases.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.purchases.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Expenses')}
              use:link
              href="/reports/expenses?start_date={sdate}&end_date={edate}"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-purple-500"
            >
              <svg
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1"
                  d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/expenses?start_date={sdate}&end_date={edate}">{$_('Expenses')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.expenses.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.expenses.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Payments')}
              use:link
              href="/reports/payments?start_date={sdate}&end_date={edate}"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-green-500"
            >
              <svg
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1"
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/payments?start_date={sdate}&end_date={edate}">{$_('Payments')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Received')}</dt>
                <dd>{format_number(data.payments.received)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Paid')}</dt>
                <dd>{format_number(data.payments.paid)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Return Sale')}
              use:link
              href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Return Sale"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-pink-500"
            >
              <svg
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  fill-rule="evenodd"
                  d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Return Sale">{$_('Return Sale')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.return_sales.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.return_sales.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Return Purchase')}
              use:link
              href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Return Purchase"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-pink-500"
            >
              <svg
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  fill-rule="evenodd"
                  d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Return Purchase">{$_('Return Purchase')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.return_purchases.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.return_purchases.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Damage Stock')}
              use:link
              href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Damage Stock"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-red-500"
            >
              <svg
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  fill-rule="evenodd"
                  d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Damage Stock">{$_('Damage Stock')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.damage_stock.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.damage_stock.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Expired Stock')}
              use:link
              href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Expired Stock"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-red-500"
            >
              <svg
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  fill-rule="evenodd"
                  d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Expired Stock">{$_('Expired Stock')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.expired_stock.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.expired_stock.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
        <li class="bg-dark-100 dark:bg-dark-900 divide-dark-200 col-span-1 flex flex-col divide-y rounded-lg text-center shadow-sm">
          <div class="flex flex-1 flex-col p-4">
            <a
              aria-label={$_('Found Unknown')}
              use:link
              href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Found Unknown"
              class="mx-auto flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-teal-500"
            >
              <svg
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
                class="mx-auto h-16 w-16 shrink-0 rounded-full text-white"
              >
                <path
                  fill-rule="evenodd"
                  d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </a>
            <h3 class="my-6 font-bold">
              <a use:link href="/reports/keepings?start_date={sdate}&end_date={edate}&type=Found Unknown">{$_('Found Unknown')}</a>
            </h3>
            <dl class="grow">
              <div class="flex justify-between">
                <dt>{$_('Tax')}</dt>
                <dd>{format_number(data.found_unknow.total_tax)}</dd>
              </div>
              <div class="flex justify-between">
                <dt>{$_('Total')}</dt>
                <dd>{format_number(data.found_unknow.total)}</dd>
              </div>
            </dl>
          </div>
        </li>
      </ul>
    {/if}
  </div>
</div>

{#if form}
  <Modal on:close={() => (form = false)} closeable={false} maxWidth="max-w-xl">
    <div class="dark:border-dark-700 -mx-6 -mt-6 mb-4 flex items-start justify-between border-b px-4 py-5 sm:px-6 print:hidden">
      <div>
        <h3 class="text-lg leading-6 font-medium">{$_('Report Form')}</h3>
        <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">{$_('Please fill the form to customize report.')}</p>
      </div>

      <button
        type="button"
        on:click={() => (form = false)}
        class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 rounded-md bg-white focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 focus:outline-hidden print:hidden"
      >
        <span class="sr-only">{$_('Close')}</span>
        <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
    <div class="relative z-30">
      <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
        <div class="col-span-full">
          <Select id="user" label="User" labelKey="name" valueKey="id" searchable={true} suggestions={users} bind:value={form_data.user} />
          <FormError errors={form_errors} key="user" />
        </div>

        <div class="sm:col-span-3">
          <label for="date" class="label"> {$_('Start Date')} </label>
          <div class="mt-1">
            <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={form_data.start_date} />
          </div>
          <FormError errors={form_errors} key="start_date" />
        </div>

        <div class="sm:col-span-3">
          <label for="date" class="label"> {$_('End Date')} </label>
          <div class="mt-1">
            <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={form_data.end_date} />
          </div>
          <FormError errors={form_errors} key="end_date" />
        </div>

        <div class="col-span-full">
          <div class="flex items-center justify-between">
            <button type="button" on:click={() => getReport()} class="btn-default mr-3"> {$_('Get Report')} </button>
            <button type="button" on:click={() => (form = false)} class="btn-secondary"> {$_('Cancel')} </button>
          </div>
        </div>
      </div>
    </div>
  </Modal>
{/if}
