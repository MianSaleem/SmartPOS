<script lang="ts">
import { onMount } from 'svelte';
import { create, toDataURL } from 'qrcode';
import { Tag, tagsToBase64 } from '@axenda/zatca';
import { createEventDispatcher } from 'svelte';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import { _state } from '@stores/AppState';
import { sale_balance, sale_change, sale_tendered, taxSummary } from '@helpers/Order';
import { QRRender } from '@helpers/QRRender';
import { _app_settings } from '@stores/AppData';
import { format_date, format_datetime, format_currency, format_quantity } from '@helpers/helpers';

const close = () => dispatch('close');
const dispatch = createEventDispatcher();

let summary = [];
let qrcode_text = '';
export let sale: any;

onMount(async () => {
  if (sale && !sale.id) {
    sale = await _sale.$get(sale.id);
    console.log(sale);
  }
  summary = await taxSummary(sale);
  // let qr_data = {
  //   sellerName: $_app_settings.company || 'UpdateCompanyName',
  //   vatRegistrationNumber: $_app_settings.tax_number || 'UpdateTaxNo',
  //   invoiceTimestamp: sale.created_at || new Date().toISOString(),
  //   invoiceTotal: sale.grand_total || 0,
  //   invoiceVatTotal: sale.total_tax_amount || 0,
  // };
  // qrcode_text = new Invoice(qr_data).toBase64();

  const tags: Tag[] = [
    new Tag(1, $_app_settings.company || 'UpdateCompanyName'),
    new Tag(2, $_app_settings.tax_number || 'UpdateTaxNo'),
    new Tag(3, new Date(sale.created_at).toISOString() || new Date().toISOString()),
    new Tag(4, sale.grand_total.toString() || '0'),
    new Tag(5, sale.total_tax_amount.toString() || '0'),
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

<div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden print:-mx-12 print:p-0">
  <div class="border-dark-200 dark:border-dark-700 flex w-full items-center justify-between border-b print:border-0 print:dark:border-0">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="flex px-4 py-5 sm:px-6 print:hidden">
        <div>
          <h3 class="text-lg leading-6 font-medium">
            {$_('Sale')} ({sale.reference || ''})
          </h3>
          <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">
            {$_('Please review the sale details below.')}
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
            <div class="logo">
              {#if $_app_settings.logo}
                <img src={URL.createObjectURL($_app_settings.logo)} alt={$_app_settings.company} class="max-h-full max-w-full" />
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
            {$_('Sale Order')}
          </div>
        </div>

        <div class="dark:border-dark-700 flex items-center gap-6 border-b px-4 py-2 sm:px-6">
          <div class="flex-1 ltr:text-left rtl:text-right">
            <div>
              {$_('Date')}:
              <span class="font-bold">{format_date(sale.date)}</span>
            </div>
            <div>
              {$_('Created at')}:
              <span class="font-bold">{format_datetime(sale.created_at)}</span>
            </div>
            <div>{$_('Id')}: <span class="font-bold">{sale.id}</span></div>
            <div>
              {$_('Reference')}: <span class="font-bold">{sale.reference}</span>
            </div>
          </div>
          <div class="">
            <div id="qr-container" class="h-[100px] w-[100px] overflow-hidden rounded-sm bg-white">
              <img src={qrcode_text} alt="" class="mx-w-full max-h-full" />
            </div>
            <!-- <div class="flex dark:hidden print:hidden print:dark:hidden w-full items-center justify-between gap-4">
              <QRcode value="{qrcode_text}" size="{96}" color="#404040" background="#FAFAFA" />
            </div>
            <div class="hidden dark:flex print:hidden print:dark:hidden w-full items-center justify-between gap-4">
              <QRcode value="{qrcode_text}" size="{96}" color="#ffffff" background="#262626" />
            </div>
            <div class="hidden dark:hidden print:flex print:dark:flex w-full items-center justify-between gap-4">
              <QRcode value="{qrcode_text}" size="{96}" color="#000000" background="#ffffff" />
            </div> -->
          </div>
        </div>

        {#if sale.status != 'Completed'}
          <div
            class="mx-4 mt-4 rounded-md bg-yellow-50 p-4 sm:mx-6 dark:bg-yellow-900 print:border print:border-yellow-500 print:dark:border print:dark:border-yellow-500 print:dark:bg-yellow-50"
          >
            <div class="flex">
              <div class="shrink-0">
                <svg
                  class="h-5 w-5 text-yellow-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fill-rule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
              </div>
              <div class="ml-3">
                <p class="text-sm font-medium text-yellow-800 dark:text-yellow-300 print:dark:text-yellow-600">
                  {$_('This order is not completed.')}
                </p>
              </div>
            </div>
          </div>
        {/if}

        {#if sale.customer}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Bill to')}:</span>
            <div class="font-extrabold">{sale.customer.name}</div>
            {#if sale.customer?.address}
              <div>{sale.customer.address}</div>
            {/if}
            {#if sale.customer?.phone}
              <div>{$_('Tel')}: {sale.customer.phone}</div>
            {/if}
            {#if sale.customer?.email}
              <div>{$_('Email')}: {sale.customer.email}</div>
            {/if}
          </div>
        {/if}

        <div class="my-4 flex flex-col px-3 sm:px-5">
          <div class="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div class="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
              <div class="dark:border-dark-700 overflow-hidden rounded-md border">
                <table class="divide-dark-200 dark:divide-dark-700 min-w-full divide-y">
                  <thead class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white">
                    <tr>
                      <th scope="col" class="px-4 py-2 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right">
                        {$_('Description')}
                      </th>
                      <th scope="col" class="w-20 px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                        {$_('Price')}
                      </th>
                      <th scope="col" class="w-20 px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                        {$_('Qty')}
                      </th>
                      <th scope="col" class="w-24 px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                        {$_('Tax')}
                      </th>
                      <th scope="col" class="w-24 px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                        {$_('Subtotal')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each sale.items as item}
                      <tr>
                        <td class="dark:border-dark-700 border-t px-4 py-2 ltr:text-left rtl:text-right">
                          <strong>{item.name} [{item.code}]</strong>
                          {#if item.alt_name}
                            <br /> {item.alt_name}
                          {/if}
                          {#if item.items && item.items.length}
                            {#each item.items as ci, cii}
                              <div>
                                <span class="text-dark-500 dark:text-dark-400">{cii + 1}.</span>
                                {ci.name}
                                <span class="text-dark-500 text-xs">&rarr;</span>
                                {format_quantity(ci.quantity * item.base_quantity)}
                              </div>
                            {/each}
                          {/if}
                        </td>
                        <td class="dark:border-dark-700 border-t px-4 py-2 align-top ltr:text-right rtl:text-left">
                          {format_currency(item.price)}
                        </td>
                        <td class="dark:border-dark-700 border-t px-4 py-2 text-center align-top">
                          {format_quantity(item.base_quantity)}
                        </td>
                        <td class="dark:border-dark-700 border-t px-4 py-2 align-top ltr:text-right rtl:text-left">
                          {format_currency(item.tax_amount)}
                        </td>
                        <td class="dark:border-dark-700 border-t px-4 py-2 align-top ltr:text-right rtl:text-left">
                          {format_currency(item.total)}
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                  <tfoot
                    class="stripe divide-dark-200 dark:divide-dark-700 text-dark-900 dark:text-dark-100 divide-y print:dark:text-black"
                  >
                    <tr>
                      <td colspan="4" class="text-dark-900 dark:text-dark-100 px-4 py-2 font-medium print:dark:text-black">
                        {$_('Total')}
                      </td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">
                        {format_currency(sale.total)}
                      </td>
                    </tr>
                    <tr>
                      <td colspan="4" class="text-dark-900 dark:text-dark-100 px-4 py-2 font-medium print:dark:text-black">
                        {$_('Total Tax Amount')}
                      </td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">
                        {format_currency(sale.total_tax_amount)}
                      </td>
                    </tr>
                    {#if sale.rounding}
                      <tr>
                        <td colspan="4" class="text-dark-900 dark:text-dark-100 px-4 py-2 font-medium print:dark:text-black">
                          {$_('Rounding')}
                        </td>
                        <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">
                          {format_currency(sale.rounding)}
                        </td>
                      </tr>
                    {/if}
                    <tr>
                      <td colspan="4" class="text-dark-900 dark:text-dark-100 px-4 py-2 font-medium print:dark:text-black">
                        {$_('Grand Total')}
                      </td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">
                        {format_currency(sale.grand_total + (sale.rounding || 0))}
                      </td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium">{$_('Cash Tendered')}</td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">{format_currency(sale_tendered(sale))}</td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium">{$_('Change Returned')}</td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">{format_currency(sale_change(sale))}</td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium">{$_('Paid')}</td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">{format_currency(sale.paid)}</td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium">{$_('Balance Due')}</td>
                      <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">{format_currency(sale_balance(sale))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>

        {#if sale.total_tax_amount}
          <div class="my-4 flex flex-col px-3 sm:px-5">
            <div class="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
              <div class="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
                <div class="dark:border-dark-700 overflow-hidden rounded-md border">
                  <table class="divide-dark-200 dark:divide-dark-700 min-w-full divide-y">
                    <thead class="bg-dark-50 dark:bg-dark-800 divide-dark-200 dark:divide-dark-700 divide-y print:dark:bg-white">
                      <tr>
                        <th
                          scope="col"
                          colspan="5"
                          class="px-4 py-2 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right"
                        >
                          {$_('Tax Summary')}
                        </th>
                      </tr>
                      <tr>
                        <th scope="col" class="px-4 py-2 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right">
                          {$_('Name')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                          {$_('Code')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                          {$_('Qty/Weight')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                          {$_('Tax Excl. amount')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium tracking-wider uppercase">
                          {$_('Tax Amount')}
                        </th>
                      </tr>
                    </thead>
                    <tbody class="divide-dark-200 dark:divide-dark-700 divide-y">
                      {#each summary as st}
                        <tr>
                          <td class="px-4 py-2"> {st.name} </td>
                          <td class="px-4 py-2 text-center">
                            {st.code || ''}
                          </td>
                          <td class="px-4 py-2 text-center">
                            {format_quantity(st.quantity)}
                          </td>
                          <td class="px-4 py-2 ltr:text-right rtl:text-left">
                            {format_currency(st.total)}
                          </td>
                          <td class="px-4 py-2 ltr:text-right rtl:text-left">
                            {format_currency(st.amount)}
                          </td>
                        </tr>
                      {/each}
                    </tbody>
                    <tfoot class="divide-dark-200 dark:divide-dark-700 text-dark-900 dark:text-dark-100 divide-y print:dark:text-black">
                      <tr class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white">
                        <td colspan="4" class="px-4 py-2 font-medium ltr:text-right rtl:text-left">
                          {$_('Total Tax Amount')}
                        </td>
                        <td class="px-4 py-2 font-bold ltr:text-right rtl:text-left">
                          {format_currency(sale.total_tax_amount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </div>
        {/if}

        {#if sale.note}
          <div class="my-4 w-full px-4 sm:px-6 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Note')}:</span>
            <div>{sale.note}</div>
          </div>
        {/if}

        <div class="w-full px-4 py-4 text-center text-sm sm:px-6">
          {$_('This is a computer-generated document. No signature is required.')}
        </div>
      </div>
    </div>
  </div>
</div>
