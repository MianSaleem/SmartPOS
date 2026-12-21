<script lang="ts">
import { onMount } from 'svelte';
import { create, toDataURL } from 'qrcode';
import { Tag, tagsToBase64 } from '@axenda/zatca';
import { createEventDispatcher } from 'svelte';

import { _ } from '@app/i18n';
import { _state } from '@stores/AppState';
import { _expense } from '@stores/Expense';
import { QRRender } from '@helpers/QRRender';
import { _app_settings } from '@stores/AppData';
import { format_date, format_datetime, format_currency } from '@helpers/helpers';

const close = () => dispatch('close');
const dispatch = createEventDispatcher();

let qrcode_text = '';
export let expense: any;

onMount(async () => {
  if (expense && !expense.id) {
    expense = await _expense.$get(expense.id);
  }
  // qrcode_text = new Invoice({
  //   sellerName: expense.company,
  //   vatRegistrationNumber: expense.tax_number,
  //   invoiceTimestamp: expense.created_at,
  //   invoiceTotal: expense.amount,
  //   invoiceVatTotal: expense.tax_amount,
  // }).toBase64();
  const tags: Tag[] = [
    new Tag(1, $_app_settings.company || 'UpdateCompanyName'),
    new Tag(2, $_app_settings.tax_number || 'UpdateTaxNo'),
    new Tag(3, new Date(expense.created_at).toISOString() || new Date().toISOString()),
    new Tag(4, expense.amount.toString() || '0'),
    new Tag(5, expense.tax_amount.toString() || '0'),
  ];
  const base64_text = tagsToBase64(tags);
  qrcode_text = await toDataURL(base64_text, {
    errorCorrectionLevel: 'H',
    type: 'svg',
    width: 270,
    margin: 2,
    color: {
      dark: '#000000FF',
      light: '#FFFFFFFF',
    },
  });
});

function print() {
  window.print();
}
</script>

<div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden">
  <div class="border-dark-200 dark:border-dark-700 flex w-full items-center justify-between border-b print:border-0 print:dark:border-0">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="flex px-4 py-5 sm:px-6 print:hidden">
        <div>
          <h3 class="text-lg leading-6 font-medium">
            {$_('Expense')} ({expense.reference || ''})
          </h3>
          <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">
            {$_('Please review the expense details below.')}
          </p>
        </div>
        <div class="absolute top-0 flex items-center gap-2 pt-4 ltr:right-0 ltr:pr-4 rtl:left-0 rtl:pl-4">
          <button
            type="button"
            on:click={() => print()}
            class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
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
          <button
            type="button"
            on:click={close}
            class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
          >
            <span class="sr-only">{$_('Close')}</span>
            <svg
              class="h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>
      <div class="bg-dark-50 dark:bg-dark-800 border-dark-200 dark:border-dark-700 border-t print:border-0 print:dark:bg-white">
        {#if $_app_settings.header_image}
          <div class="header_image">
            <img src={URL.createObjectURL($_app_settings.header_image)} alt={$_app_settings.company} class="mx-auto max-h-[151px] w-full" />
          </div>
        {:else}
          <div class="dark:border-dark-700 flex items-start justify-between gap-6 border-b px-4 py-2 sm:px-6">
            <div class="logo h-20">
              {#if $_app_settings.logo}
                <img src={URL.createObjectURL($_app_settings.logo)} alt={$_app_settings.company} class="max-h-full" />
              {/if}
            </div>
            <div class="max-w-xs flex-1 text-sm ltr:text-right rtl:text-left">
              <ul>
                <li>
                  <strong>{$_app_settings.company}</strong>
                </li>
                {#if $_app_settings.company_no}
                  <li>
                    {$_('Reg.')}: <strong>{$_app_settings.company_no}</strong>
                  </li>
                {/if}
                {#if $_app_settings.tax_number}
                  <li>
                    {$_('Tax No.')}: <strong>{$_app_settings.tax_number}</strong>
                  </li>
                {/if}
                <li>
                  {$_app_settings.email}
                  <span class="text-dark-300 dark:text-dark-600 print:dark:text-dark-300">|</span>
                  {$_app_settings.phone}
                </li>
                <li>
                  {$_app_settings.address}
                  {$_app_settings.state}
                  {$_app_settings.country}
                </li>
              </ul>
            </div>
          </div>
        {/if}

        <div class="dark:border-dark-700 border-t border-b-2 p-4">
          <div class="text-center font-extrabold uppercase">
            {$_('Expense Note')}
          </div>
        </div>

        <div class="dark:border-dark-700 flex items-center gap-6 border-b px-4 py-2 sm:px-6">
          <div class="flex-1">
            <div>
              {$_('Date')}:
              <span class="font-bold">{format_date(expense.date)}</span>
            </div>
            <div>
              {$_('Created at')}:
              <span class="font-bold">{format_datetime(expense.created_at)}</span>
            </div>
            <div>{$_('Id')}: <span class="font-bold">{expense.id}</span></div>
            <div>
              {$_('Reference')}:
              <span class="font-bold">{expense.reference}</span>
            </div>
            <!-- <div>{qrcode_text}</div> -->
          </div>
          {#if expense.tax_number}
            <div class="">
              <div id="qr-container" class="h-[100px] w-[100px] overflow-hidden rounded-sm bg-white">
                <img src={qrcode_text} alt="" class="mx-w-full max-h-full" />
              </div>
            </div>
          {/if}
        </div>

        {#if expense.company}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('From')}:</span>
            <div class="font-extrabold">{expense.company}</div>
            {#if expense.tax_number}
              <div>
                {$_('Tax No.')}:
                <span class="font-bold">{expense.tax_number}</span>
              </div>
            {/if}
          </div>
        {/if}

        <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
          <div class="dark:border-dark-700 rounded-md border p-4">
            {#if expense.discount_amount}
              <div class="mb-2 flex items-center justify-between">
                {$_('Discount')}
                <span class="font-bold">{format_currency(expense.discount_amount)}</span>
              </div>
            {/if}
            {#if expense.tax_amount}
              <div class="mb-2 flex items-center justify-between">
                {$_('Tax')}
                <span class="font-bold">{format_currency(expense.tax_amount)}</span>
              </div>
            {/if}
            <div class="flex items-center justify-between">
              {$_('Amount')}
              <span class="font-bold">{format_currency(expense.amount)}</span>
            </div>
          </div>
        </div>

        {#if expense.note}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Note')}:</span>
            <div>{expense.note}</div>
          </div>
        {/if}

        <div class="w-full px-4 py-4 text-center text-sm sm:px-6">
          {$_('This is a computer-generated document. No signature is required.')}
        </div>
      </div>
    </div>
  </div>
</div>
