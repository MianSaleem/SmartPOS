<script lang="ts">
// Tauri
import { invoke } from '@tauri-apps/api/core';
import { dataDir, join } from '@tauri-apps/api/path';
import { writeFile } from '@tauri-apps/plugin-fs';

import { create, toDataURL } from 'qrcode';
import { Tag, tagsToBase64 } from '@axenda/zatca';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { QRRender } from '@helpers/QRRender';
import { sale_balance, sale_change, sale_payable, sale_tendered } from '@helpers/Order';
// import Loading from '@shared/Loading.svelte';
import { _app_settings } from '@app/Stores/AppData';
import { notifications } from '@stores/Notifications';
import { _state, _app_printers, _cash_drawer } from '@stores/AppState';
import {
  format_date,
  format_datetime,
  format_decimal,
  format_number,
  format_quantity,
  readFileAsync,
  base64ToArrayBuffer,
  padString,
} from '@helpers/helpers';

const close = () => dispatch('close');
const dispatch = createEventDispatcher();

let qrcode_text = '';
export let type = null;
export let print_order = {};
export const drawer = false;

let order = { ...print_order };
// grand_total is stored before rounding; the customer pays the rounded total (see sale_payable).
const rounding = format_decimal(order.rounding);
const payable = sale_payable(order);
const balance = sale_balance(order);
const tendered = sale_tendered(order);
const change = sale_change(order);

onMount(async () => {
  // let qr_data = {
  //   sellerName: $_app_settings.company || 'UpdateCompanyName',
  //   vatRegistrationNumber: $_app_settings.tax_number || 'UpdateTaxNo',
  //   invoiceTimestamp: sale.created_at || new Date().toISOString(),
  //   invoiceTotal: sale.grand_total || 0,
  //   invoiceVatTotal: sale.total_tax_amount || 0,
  // };
  // qrcode_text = new Invoice(qr_data).toBase64();
  if (type == 'Receipt') {
    const tags: Tag[] = [
      new Tag(1, $_app_settings.company || 'UpdateCompanyName'),
      new Tag(2, $_app_settings.tax_number || 'UpdateTaxNo'),
      new Tag(3, new Date(order.created_at).toISOString() || new Date().toISOString()),
      new Tag(4, payable.toString()),
      new Tag(5, order.total_tax_amount.toString() || '0'),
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
  }
});

async function openCashDrawer() {
  let printers = $_app_printers.filter(p => p.receipt);
  if ($_app_printers && printers.length) {
    for (const p of printers) {
      await invoke('print_json', {
        message: JSON.stringify({
          printer: p,
          type: 'open-cashdrawer',
          data: { cash_drawer: $_cash_drawer },
        }),
      }).catch(err => {
        console.log(err);
        notifications.error($_('Error'), err);
      });
    }
    _cash_drawer.set(false);
  } else {
    notifications.error($_('Error'), $_('No printer found, please setup printer first.'));
  }
}

async function printNow() {
  let printers = [];
  if (type == 'Order') {
    printers = $_app_printers.filter(p => p.order);
  } else {
    printers = $_app_printers.filter(p => p.receipt);
  }
  if ($_app_printers && printers.length) {
    for (const p of printers) {
      // console.log('p.chars_per_line', p.chars_per_line);

      let cpl = Number(p.chars_per_line) || 42;

      let ext = null;
      let logo = null;

      try {
        if ($_app_settings.logo) {
          ext = $_app_settings.logo.type.split('/').pop();
          logo = await join(await dataDir(), 'smartpos', 'logo.' + ext);
          let contentBuffer = await readFileAsync($_app_settings.logo);
          contentBuffer = base64ToArrayBuffer(contentBuffer.toString().split(',').pop());
          await writeFile(logo, new Uint8Array(contentBuffer));
        }
      } catch (e) {}

      if (type == 'Receipt') {
        try {
          let qr_image = await join(await dataDir(), 'SmartPOS_QR_image.png');
          let contentBuffer = base64ToArrayBuffer(qrcode_text.toString().split(',').pop());
          await writeFile(qr_image, new Uint8Array(contentBuffer));
        } catch (e) {}
      }

      var heading = '';
      var item_text = '';
      var totals_text = '';
      if (type == 'Order') {
        order.items.forEach(function (item, index) {
          item_text += padString('#' + (index + 1), 5);
          item_text += padString(item.name, cpl - 5 - 8);
          item_text += padString(format_quantity(item.quantity), 8, true);
          item_text += '\n';
        });
      } else {
        order.items.forEach(function (item, index) {
          item_text += padString('#' + (index + 1), 5);
          item_text += padString(item.name, cpl - 5);
          item_text += '\n';
          item_text += padString('', 5) + padString(format_quantity(item.quantity) + ' x ' + format_number(item.price), cpl / 2);
          item_text += padString(format_number(item.total), cpl / 2 - 5, true);
          item_text += '\n';
        });

        if ($_app_settings.company_no) {
          heading += $_('Reg') + ': ' + $_app_settings.company_no + '\n';
        }
        if ($_app_settings.tax_number) {
          heading += $_('Tax No.') + ': ' + $_app_settings.tax_number + '\n';
        }
        if ($_app_settings.address || $_app_settings.state) {
          heading += $_app_settings.address + ' ' + $_app_settings.state + ' ' + $_app_settings.country + '\n';
        }
        if ($_app_settings.phone) {
          heading += $_app_settings.phone + '\n';
        }
        if ($_app_settings.email) {
          heading += $_app_settings.email + '\n';
        }
        heading += '\n' + $_app_settings.receipt_header + '\n';

        let scol = cpl / 2 / 2;
        let lcol = cpl / 2 + scol;
        // console.log(Math.floor(lcol), Math.ceil(scol));

        totals_text += padString($_('Total') + ' :', Math.floor(lcol), true);
        totals_text += padString(format_number(order.total), Math.ceil(scol), true);
        totals_text += '\n';

        if (order.total_discount_amount) {
          totals_text += padString($_('Discount') + ' :', Math.floor(lcol), true);
          totals_text += padString(format_number(order.total_discount_amount), Math.ceil(scol), true);
          totals_text += '\n';
        }

        totals_text += padString($_('Tax') + ' :', Math.floor(lcol), true);
        totals_text += padString(format_number(order.total_tax_amount), Math.ceil(scol), true);
        totals_text += '\n';

        const totalLine = (label: string, value: number) =>
          padString($_(label) + ' :', Math.floor(lcol), true) + padString(format_number(value), Math.ceil(scol), true) + '\n';

        if (rounding) {
          totals_text += totalLine('Rounding', rounding);
        }
        totals_text += totalLine('Grand Total', payable);
        if (type == 'Receipt') {
          totals_text += totalLine('Cash Tendered', tendered);
          totals_text += totalLine('Change Returned', change);
          totals_text += totalLine('Paid', order.paid);
          totals_text += totalLine('Balance', balance);
        }
      }

      let data = {
        store_name: $_app_settings.company,
        heading,
        header: type,
        cash_drawer: $_cash_drawer,
        info: `Order Ref: ${order.order_ref}\nDate: ${format_date(new Date(order.date))}\n${
          order.reference ? 'Ref: ' + order.reference + '\n' : ''
        }Customer: ${order.customer.name}\nUser: ${order.user.name}`,
        items: item_text,
        totals: totals_text,
        footer: order.note + '\n' + $_app_settings.receipt_footer,
      };

      // console.log(data, order);

      await invoke('print_json', {
        message: JSON.stringify({
          logo,
          logo_ext: ext,
          type: '',
          printer: p,
          data,
        }),
      }).catch();
      _cash_drawer.set(false);
    }
  } else {
    window.print();
  }
}
</script>

<div class="-m-6 flex-1 overflow-y-auto print:overflow-auto">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4 print:hidden">
    <h1 class="text-lg leading-6 font-medium sm:truncate">
      {$_('Print')}
      {$_(type)}
    </h1>
    <div class="absolute top-0 flex items-center gap-2 pt-4 ltr:right-0 ltr:pr-4 rtl:left-0 rtl:pl-4">
      {#if type == 'Receipt'}
        <button
          type="button"
          on:click={() => openCashDrawer()}
          class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
        >
          <span class="sr-only">{$_('Open Cash Drawer')}</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20">
            <path
              fill="currentColor"
              d="M7.16 3a2 2 0 0 0-1.736 1.008l-1.16 2.03A2 2 0 0 0 4 7.032V9a1 1 0 0 0 1 1h.071l-.716 2.007A1.5 1.5 0 0 0 3 13.5v2A1.5 1.5 0 0 0 4.5 17h11a1.5 1.5 0 0 0 1.5-1.5v-2a1.5 1.5 0 0 0-1.355-1.493L14.93 10H15a1 1 0 0 0 1-1V7.031a2 2 0 0 0-.264-.992l-1.16-2.031A2 2 0 0 0 12.839 3zm7.412 6l-.715-2H15v2zm-1.777-2l1.786 5H5.419l1.786-5zM6.143 7l-.714 2H5V7zM8.5 14h3a.5.5 0 0 1 0 1h-3a.5.5 0 0 1 0-1"
            ></path>
          </svg>
        </button>
      {/if}
      <button
        type="button"
        on:click={() => printNow()}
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
        on:click={() => close()}
        class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden print:hidden"
      >
        <span class="sr-only">{$_('Close')}</span>
        <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
  </div>

  <div class="mx-auto max-w-sm text-sm print:block print:h-full print:w-full print:overflow-auto">
    {#if type != 'Order'}
      <div class="mx-auto mt-4 mb-2 max-w-xs px-6 print:mt-0">
        {#if $_app_settings.logo}
          <div class="mb-6 h-16 text-center" style="max-width: 300px;">
            <img src={URL.createObjectURL($_app_settings.logo)} alt={$_app_settings.company} class="mx-auto max-h-full" />
          </div>
        {/if}
        <div class="text-center">
          <ul>
            <li class="font-bold">{$_app_settings.company}</li>
            {#if $_app_settings.company_no}
              <li class="text-xs">{$_('Reg.')}: {$_app_settings.company_no}</li>
            {/if}
            {#if $_app_settings.tax_number}
              <li class="text-xs">{$_('Tax No.')}: {$_app_settings.tax_number}</li>
            {/if}
            <li>{$_app_settings.email}</li>
            <li>{$_app_settings.phone}</li>
            <li>{$_app_settings.address} {$_app_settings.state} {$_app_settings.country}</li>
          </ul>
        </div>
      </div>
    {:else}
      <div class="mt-4 mb-2 text-center font-bold print:mt-0">{$_app_settings.company}</div>
    {/if}

    {#if $_app_settings.receipt_header}
      <div class="mb-4 text-center">
        {$_app_settings.receipt_header}
      </div>
    {/if}

    <div class="mb-4 text-center text-base font-bold uppercase">
      {$_(type)}
    </div>

    <div class="px-4 ltr:text-left rtl:text-right">
      <ul>
        <li>{$_('Order Ref')}: <strong>{order.order_ref}</strong></li>
        {#if order.customer}
          <li>{$_('Customer')}: <strong>{order.customer.name}</strong></li>
        {/if}
        {#if order.user}
          <li>{$_('Created by')}: <strong>{order.user.name}</strong></li>
        {/if}
        <li>{$_('Created at')}: <strong>{format_datetime(order.created_at)}</strong></li>
        {#if order.id && order.id != order.order_id}
          <li>{$_('Id')}: <strong>{order.id}</strong></li>
        {/if}
        {#if order.order_id && type != 'Receipt'}
          <li>{$_('oId')}: <strong>{order.order_id}</strong></li>
        {/if}
        {#if order.reference}
          <li>{$_('Reference')}: <strong>{order.reference}</strong></li>
        {/if}
      </ul>
    </div>

    <div class="dark:divide-dark-600 print:divide-nautral-200 divide-y p-4">
      {#if order.items && order.items.length}
        <div class="flex items-start gap-x-1 {type != 'Order' ? 'justify-start' : 'justify-between'} py-1">
          <div class="grow ltr:ml-3 ltr:text-left rtl:mr-3 rtl:text-right">{$_('Description')}</div>
          <div class="w-12 text-center">{$_('Qty')}</div>
          {#if type != 'Order'}
            <div class="w-16 text-center">{$_('Price')}</div>
            <div class="w-16 text-center">{$_('Total')}</div>
          {/if}
        </div>
        {#each order.items as item, index}
          <div class="flex items-start gap-x-1 {type != 'Order' ? 'justify-start' : 'justify-between'} py-1">
            <div class="grow ltr:text-left rtl:text-right">
              <span class="inline-block w-5 text-xs ltr:text-right rtl:text-left">{index + 1}.</span>
              {item.name}
            </div>
            <div class="w-12 text-center">{format_quantity(item.quantity)}</div>
            {#if type != 'Order'}
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(item.unit_price)}</div>
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(item.total)}</div>
            {/if}
          </div>
        {/each}
        {#if type != 'Order'}
          <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
            <div class="grow">{$_('Total')}</div>
            <div class="w-16 ltr:text-right rtl:text-left">{format_number(order.total)}</div>
          </div>
          <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
            <div class="grow">{$_('Total Tax Amount')}</div>
            <div class="w-16 ltr:text-right rtl:text-left">{format_number(order.total_tax_amount)}</div>
          </div>
          {#if rounding}
            <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
              <div class="grow">{$_('Rounding')}</div>
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(rounding)}</div>
            </div>
          {/if}
          <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
            <div class="grow">{$_('Grand Total')}</div>
            <div class="w-16 ltr:text-right rtl:text-left">{format_number(payable)}</div>
          </div>
          {#if type == 'Receipt'}
            <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
              <div class="grow">{$_('Cash Tendered')}</div>
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(tendered)}</div>
            </div>
            <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
              <div class="grow">{$_('Change Returned')}</div>
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(change)}</div>
            </div>
            <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
              <div class="grow">{$_('Paid')}</div>
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(order.paid)}</div>
            </div>
            <div class="flex items-start justify-between gap-x-1 py-1 font-bold">
              <div class="grow">{$_('Balance')}</div>
              <div class="w-16 ltr:text-right rtl:text-left">{format_number(balance)}</div>
            </div>
          {/if}
        {/if}
      {/if}
    </div>

    {#if type == 'Receipt'}
      <div class="mb-6 flex items-center justify-center">
        <div id="qr-container" class="h-[100px] w-[100px] overflow-hidden rounded-sm bg-white">
          <img src={qrcode_text} alt="" class="mx-w-full max-h-full" />
        </div>
      </div>
    {/if}

    {#if order.note}
      <div class="mb-4 text-center">
        {order.note}
      </div>
    {/if}

    {#if $_app_settings.receipt_footer}
      <div class="mb-4 text-center">
        {$_app_settings.receipt_footer}
      </div>
    {/if}

    <!-- <QRcode value="{qrcode_text}" size="{96}" color="#000000" background="#ffffff" /> -->
  </div>
</div>
