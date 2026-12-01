<script lang="ts">
import { onMount } from 'svelte';
import { create, toDataURL } from 'qrcode';
import { Invoice, Tag, tagsToBase64 } from '@axenda/zatca';
import { createEventDispatcher } from 'svelte';

import { _ } from '@app/i18n';
import { _state } from '@stores/AppState';
import { _keeping } from '@stores/Keeping';
import { taxSummary } from '@helpers/Order';
import { QRRender } from '@helpers/QRRender';
import { _app_settings } from '@stores/AppData';
import { format_date, format_datetime, format_number, format_quantity } from '@helpers/helpers';

const close = () => dispatch('close');
const dispatch = createEventDispatcher();

let summary = [];
let qrcode_text = '';
export let keeping: any;

onMount(async () => {
  if (keeping && !keeping.id) {
    keeping = await _keeping.$get(keeping.id);
  }
  summary = await taxSummary(keeping);
  // qrcode_text = new Invoice({
  //   sellerName: $_app_settings.company,
  //   vatRegistrationNumber: $_app_settings.tax_number,
  //   invoiceTimestamp: keeping.created_at,
  //   invoiceTotal: keeping.grand_total,
  //   invoiceVatTotal: keeping.total_tax_amount,
  // }).toBase64();

  const tags: Tag[] = [
    new Tag(1, $_app_settings.company || 'UpdateCompanyName'),
    new Tag(2, $_app_settings.tax_number || 'UpdateTaxNo'),
    new Tag(3, new Date(keeping.created_at).toISOString() || new Date().toISOString()),
    new Tag(4, keeping.grand_total.toString() || '0'),
    new Tag(5, keeping.total_tax_amount.toString() || '0'),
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

<div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden print:p-0 print:-mx-12">
  <div class="flex w-full items-center justify-between border-b border-dark-200 dark:border-dark-700 print:border-0 print:dark:border-0">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="print:hidden flex px-4 py-5 sm:px-6">
        <div>
          <h3 class="text-lg leading-6 font-medium">
            {$_('Keeping')} ({keeping.reference || ''})
          </h3>
          <p class="mt-1 max-w-2xl text-sm text-dark-500 dark:text-dark-400">
            {$_('Please review the keeping details below.')}
          </p>
        </div>
        <div class="flex absolute top-0 ltr:right-0 rtl:left-0 pt-4 ltr:pr-4 rtl:pl-4 items-center gap-2">
          <button
            type="button"
            on:click={() => print()}
            class="print:hidden bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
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
            class="print:hidden bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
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
      <div class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white border-t border-dark-200 dark:border-dark-700 print:border-0">
        {#if $_app_settings.header_image}
          <div class="header_image">
            <img src={URL.createObjectURL($_app_settings.header_image)} alt={$_app_settings.company} class="max-h-[151px] w-full mx-auto" />
          </div>
        {:else}
          <div class="flex items-start justify-between gap-6 px-4 sm:px-6 py-2 border-b dark:border-dark-700">
            <div class="logo">
              {#if $_app_settings.logo}
                <img src={URL.createObjectURL($_app_settings.logo)} alt={$_app_settings.company} class="max-h-full" />
              {/if}
            </div>
            <div class="flex-1 max-w-xs ltr:text-right rtl:text-left text-sm">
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

        <div class="p-4 border-b-2 border-t dark:border-dark-700">
          <div class="text-center uppercase font-extrabold">
            {$_(keeping.type)}
          </div>
        </div>

        <div class="flex items-center gap-6 px-4 sm:px-6 py-2 border-b dark:border-dark-700">
          <div class="flex-1">
            <div>
              {$_('Date')}:
              <span class="font-bold">{format_date(keeping.date)}</span>
            </div>
            <div>
              {$_('Created at')}:
              <span class="font-bold">{format_datetime(keeping.created_at)}</span>
            </div>
            <div>{$_('Id')}: <span class="font-bold">{keeping.id}</span></div>
            <div>
              {$_('Reference')}:
              <span class="font-bold">{keeping.reference}</span>
            </div>
            <!-- <div>{qrcode_text}</div> -->
          </div>
          <div class="">
            <div id="qr-container" class="h-[100px] w-[100px] rounded-sm overflow-hidden bg-white">
              <img src={qrcode_text} alt="" class="mx-w-full max-h-full" />
            </div>
          </div>
        </div>

        {#if keeping.type == 'Return Sale' && keeping.customer}
          <div class="w-full px-4 sm:px-6 my-4 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('From')}:</span>
            <div class="font-extrabold">{keeping.customer.name}</div>
            {#if keeping.customer.address}
              <div>{keeping.customer.address}</div>
            {/if}
            {#if keeping.customer.phone}
              <div>{$_('Tel')}: {keeping.customer.phone}</div>
            {/if}
            {#if keeping.customer.email}
              <div>{$_('Email')}: {keeping.customer.email}</div>
            {/if}
          </div>
        {:else if keeping.type == 'Return Purchase' && keeping.supplier}
          <div class="w-full px-4 sm:px-6 my-4 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('To')}:</span>
            <div class="font-extrabold">{keeping.supplier.name}</div>
            {#if keeping.supplier.address}
              <div>{keeping.supplier.address}</div>
            {/if}
            {#if keeping.supplier.phone}
              <div>{$_('Tel')}: {keeping.supplier.phone}</div>
            {/if}
            {#if keeping.supplier.email}
              <div>{$_('Email')}: {keeping.supplier.email}</div>
            {/if}
          </div>
        {/if}

        <div class="flex flex-col px-3 sm:px-5 my-4">
          <div class="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div class="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
              <div class="overflow-hidden border dark:border-dark-700 rounded-md">
                <table class="min-w-full divide-y divide-dark-200 dark:divide-dark-700">
                  <thead class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white">
                    <tr>
                      <th scope="col" class="px-4 py-2 ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider">
                        {$_('Description')}
                      </th>
                      <th scope="col" class="w-20 px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                        {$_('Price')}
                      </th>
                      <th scope="col" class="w-20 px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                        {$_('Qty')}
                      </th>
                      <th scope="col" class="w-24 px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                        {$_('Tax')}
                      </th>
                      <th scope="col" class="w-24 px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                        {$_('Subtotal')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each keeping.items as item}
                      <tr>
                        <td class="border-t dark:border-dark-700 px-4 py-2">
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
                        <td class="align-top border-t dark:border-dark-700 px-4 py-2 text-right">
                          {format_number(item.price)}
                        </td>
                        <td class="align-top border-t dark:border-dark-700 px-4 py-2 text-center">
                          {format_quantity(item.base_quantity)}
                        </td>
                        <td class="align-top border-t dark:border-dark-700 px-4 py-2 text-right">
                          {format_number(item.tax_amount)}
                        </td>
                        <td class="align-top border-t dark:border-dark-700 px-4 py-2 text-right">
                          {format_number(item.total)}
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                  <tfoot
                    class="stripe divide-y divide-dark-200 dark:divide-dark-700 text-dark-900 print:dark:text-black dark:text-dark-100"
                  >
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium text-dark-900 print:dark:text-black dark:text-dark-100">
                        {$_('Total')}
                      </td>
                      <td class="px-4 py-2 font-bold text-right">
                        {format_number(keeping.total)}
                      </td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium text-dark-900 print:dark:text-black dark:text-dark-100">
                        {$_('Total Tax Amount')}
                      </td>
                      <td class="px-4 py-2 font-bold text-right">
                        {format_number(keeping.total_tax_amount)}
                      </td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium text-dark-900 print:dark:text-black dark:text-dark-100">
                        {$_('Grand Total')}
                      </td>
                      <td class="px-4 py-2 font-bold text-right">
                        {format_number(keeping.grand_total)}
                      </td>
                    </tr>
                    <!-- <tr>
                      <td colspan="4" class="px-4 py-2 font-medium">{$_('Paid')}</td>
                      <td class="px-4 py-2 font-bold text-right">{format_number(keeping.paid)}</td>
                    </tr>
                    <tr>
                      <td colspan="4" class="px-4 py-2 font-medium">{$_('Balance Due')}</td>
                      <td class="px-4 py-2 font-bold text-right">{format_number(keeping.grand_total - keeping.paid)}</td>
                    </tr> -->
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>

        {#if keeping.total_tax_amount}
          <div class="flex flex-col px-3 sm:px-5 my-4">
            <div class="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
              <div class="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                <div class="overflow-hidden border dark:border-dark-700 rounded-md">
                  <table class="min-w-full divide-y divide-dark-200 dark:divide-dark-700">
                    <thead class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-200 dark:divide-dark-700">
                      <tr>
                        <th
                          scope="col"
                          colspan="5"
                          class="px-4 py-2 ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider"
                        >
                          {$_('Tax Summary')}
                        </th>
                      </tr>
                      <tr>
                        <th scope="col" class="px-4 py-2 ltr:text-left rtl:text-right text-xs font-medium uppercase tracking-wider">
                          {$_('Name')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                          {$_('Code')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                          {$_('Qty/Weight')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                          {$_('Tax Excl. amount')}
                        </th>
                        <th scope="col" class="px-4 py-2 text-center text-xs font-medium uppercase tracking-wider">
                          {$_('Tax Amount')}
                        </th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-dark-200 dark:divide-dark-700">
                      {#each summary as st}
                        <tr>
                          <td class="px-4 py-2"> {st.name} </td>
                          <td class="px-4 py-2 text-center">
                            {st.code || ''}
                          </td>
                          <td class="px-4 py-2 text-center">
                            {format_quantity(st.quantity)}
                          </td>
                          <td class="px-4 py-2 text-right">
                            {format_number(st.total)}
                          </td>
                          <td class="px-4 py-2 text-right">
                            {format_number(st.amount)}
                          </td>
                        </tr>
                      {/each}
                    </tbody>
                    <tfoot class="divide-y divide-dark-200 dark:divide-dark-700 text-dark-900 print:dark:text-black dark:text-dark-100">
                      <tr class="bg-dark-50 dark:bg-dark-800 print:dark:bg-white">
                        <td colspan="4" class="px-4 py-2 ltr:text-right rtl:text-left font-medium">
                          {$_('Total Tax Amount')}
                        </td>
                        <td class="px-4 py-2 font-bold text-right">
                          {format_number(keeping.total_tax_amount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </div>
        {/if}

        {#if keeping.note}
          <div class="w-full px-4 sm:px-6 my-4 ltr:text-left rtl:text-right">
            <span class="text-sm">{$_('Note')}:</span>
            <div>{keeping.note}</div>
          </div>
        {/if}

        <div class="w-full px-4 sm:px-6 py-4 text-sm text-center">
          {$_('This is a computer-generated document. No signature is required.')}
        </div>
      </div>
    </div>
  </div>
</div>
