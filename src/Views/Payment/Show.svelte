<script lang="ts">
import { onMount } from 'svelte';
import { create, toDataURL } from 'qrcode';
import { Invoice, Tag, tagsToBase64 } from '@axenda/zatca';
import { createEventDispatcher } from 'svelte';

import { _ } from '@app/i18n';
import { _state } from '@stores/AppState';
import { QRRender } from '@helpers/QRRender';
import { _payment } from '@stores/Payment';
import { _app_settings } from '@stores/AppData';
import { format_date, format_datetime, format_currency } from '@helpers/helpers';

const close = () => dispatch('close');
const dispatch = createEventDispatcher();

let qrcode_text = '';
export let payment: any;

onMount(async () => {
  if (payment && !payment.id) {
    payment = await _payment.$get(payment.id);
  }
  // qrcode_text = new Invoice({
  //   sellerName: $_app_settings.company,
  //   vatRegistrationNumber: $_app_settings.tax_number,
  //   invoiceTimestamp: payment.created_at,
  //   invoiceTotal: payment.amount,
  //   invoiceVatTotal: '0',
  // }).toBase64();

  const tags: Tag[] = [
    new Tag(1, $_app_settings.company || 'UpdateCompanyName'),
    new Tag(2, $_app_settings.tax_number || 'UpdateTaxNo'),
    new Tag(3, new Date(payment.created_at).toISOString() || new Date().toISOString()),
    new Tag(4, payment.amount.toString() || '0'),
    new Tag(5, '0'),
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
            {$_('Payment')} ({payment.reference || ''})
          </h3>
          <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">
            {$_('Please review the payment details below.')}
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
            {$_('Payment Note')}
          </div>
        </div>

        <div class="dark:border-dark-700 flex items-center gap-6 border-b px-4 py-2 sm:px-6">
          <div class="flex-1">
            <div>
              {$_('Date')}:
              <span class="font-bold">{format_date(payment.date)}</span>
            </div>
            <div>
              {$_('Method')}:
              <span class="font-bold">{$_(payment.method)}</span>
            </div>
            <div>
              {$_('Created at')}:
              <span class="font-bold">{format_datetime(payment.created_at)}</span>
            </div>
            <div>{$_('Id')}: <span class="font-bold">{payment.id}</span></div>
            <div>
              {$_('Reference')}:
              <span class="font-bold">{payment.reference}</span>
            </div>
            <!-- <div>{qrcode_text}</div> -->
          </div>
          <div class="">
            <div id="qr-container" class="h-[100px] w-[100px] overflow-hidden rounded-sm bg-white">
              <img src={qrcode_text} alt="" class="mx-w-full max-h-full" />
            </div>
          </div>
        </div>

        {#if payment.customer}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Received from')}:</span>
            <div class="font-extrabold">{payment.customer.name}</div>
            {#if payment.customer.address}
              <div>{payment.customer.address}</div>
            {/if}
            {#if payment.customer.phone}
              <div>{$_('Tel')}: {payment.customer.phone}</div>
            {/if}
            {#if payment.customer.email}
              <div>{$_('Email')}: {payment.customer.email}</div>
            {/if}
          </div>
        {:else if payment.supplier}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Sent to')}:</span>
            <div class="font-extrabold">{payment.supplier.name}</div>
            {#if payment.supplier.address}
              <div>{payment.supplier.address}</div>
            {/if}
            {#if payment.supplier.phone}
              <div>{$_('Tel')}: {payment.supplier.phone}</div>
            {/if}
            {#if payment.supplier.email}
              <div>{$_('Email')}: {payment.supplier.email}</div>
            {/if}
          </div>
        {/if}

        <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
          <div class="dark:border-dark-700 flex items-center justify-between rounded-md border p-4">
            {$_('Amount')}
            <span class="font-bold">{format_currency(payment.amount)}</span>
          </div>
        </div>

        {#if payment.note}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Note')}:</span>
            <div>{payment.note}</div>
          </div>
        {/if}

        <div class="w-full px-4 py-4 text-center text-sm sm:px-6">
          {$_('This is a computer-generated document. No signature is required.')}
        </div>
      </div>
    </div>
  </div>
</div>
