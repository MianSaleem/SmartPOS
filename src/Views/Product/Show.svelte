<script lang="ts">
import { onMount } from 'svelte';
import Barcode from 'svelte-barcode';
import { create, toDataURL } from 'qrcode';

import { _ } from '@app/i18n';
import { _state } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import { QRRender } from '@helpers/QRRender';
import { _product } from '@app/Stores/Product';
import { format_number, format_quantity } from '@app/Helpers/helpers';

let qrcode_text = '';
export let product: any;

onMount(async () => {
  // if (product && !product.id) {
  //   product = await _product.$get(product.id);
  // }
  if (product.type == 'Combo') {
    let si = [];
    for await (const ci of product.items) {
      let item = await _product.$get(ci.id);
      si.push({ ...ci, code: item.code, name: item.name });
    }
    product.items = si;
  }
  qrcode_text = await toDataURL(product.code, {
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
</script>

<div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden">
  <div class="flex w-full items-center justify-between border-b border-dark-200 dark:border-dark-700">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="px-4 py-5 sm:px-6">
        <h3 class="text-lg leading-6 font-medium">
          {$_('Product Data')} ({product.name || ''})
        </h3>
        <p class="mt-1 max-w-2xl text-sm text-dark-500 dark:text-dark-400">
          {$_('Please review the product details below.')}
        </p>
      </div>
      <div class="border-t border-dark-200 dark:border-dark-700">
        <dl class="w-full bg-stripe">
          {#if product.photo}
            <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dd class="mt-1 text-sm sm:mt-0 col-span-full flex items-center justify-center">
                <img src={URL.createObjectURL(product.photo)} alt={product.code} class="rounded-md" />
              </dd>
            </div>
          {/if}
          <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <!-- <dt class="text-sm font-medium text-dark-500 dark:text-dark-400"></dt> -->
            <dd class="mt-1 text-sm sm:mt-0 col-span-full">
              <span class="flex items-center justify-around">
                <div id="barcode-container" class="h-[80px] rounded-sm overflow-hidden bg-white">
                  <Barcode
                    value={product.code}
                    elementTag={'canvas'}
                    options={{
                      format: product.symbology,
                      width: 2,
                      margin: 3,
                      height: 74,
                      displayValue: false,
                      lineColor: '#000000',
                      background: '#FFFFFF',
                    }}
                  />
                </div>
                <!-- <QRcode value="{product.code}" size="{50}" color="#000000" background="#FAFAFA" /> -->
                <div id="qr-container" class="h-[80px] w-[80px] rounded-sm overflow-hidden bg-white">
                  <img src={qrcode_text} alt="" class="mx-w-full max-h-full" />
                </div>
              </span>
              <!-- <span class="hidden dark:flex items-center justify-around">
                <Barcode
                  value="{product.code}"
                  elementTag="{'canvas'}"
                  options="{{
                    format: product.symbology,
                    width: 2,
                    margin: 0,
                    height: 44,
                    displayValue: false,
                    lineColor: '#ffffff',
                    background: '#262626',
                  }}" />
                <QRcode value="{product.code}" size="{50}" color="#ffffff" background="#262626" />
              </span> -->
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Code')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">{product.code}</dd>
          </div>
          <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Name')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">{product.name}</dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Type')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              {$_(product.type)}
            </dd>
          </div>
          {#if product.type == 'Combo'}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">
                {$_('Items')}
              </dt>
              <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
                {#each product.items as ci, cii}
                  <div class="flex items-center gap-2 py-1 px-2 rounded-md">
                    <span class="text-dark-500 dark:text-dark-400">{cii + 1}.</span>
                    {ci.name}
                    <span class="text-dark-500 ml-auto">{$_('Qty')}:</span>
                    {format_quantity(ci.quantity)}
                  </div>
                {/each}
              </dd>
            </div>
          {:else}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">
                {$_('Quantity')}
              </dt>
              <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
                {format_quantity(product.quantity)}
              </dd>
            </div>
          {/if}
          {#if $AppUser.admin || $AppUser.manager}
            <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Cost')}</dt>
              <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
                {format_number(product.cost)}
              </dd>
            </div>
          {/if}
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Price')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              {format_number(product.price)}
            </dd>
          </div>
          <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">
              {$_('Category')}
            </dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              {product.category?.name}
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Unit')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              {product.unit?.name || ''}
            </dd>
          </div>
          <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">{$_('Taxes')}</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              {product.taxes?.map(t => t.name).join(', ') || ''}
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">
              {$_('Tax Method')}
            </dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              {product.tax_method ? $_(product.tax_method) : ''}
            </dd>
          </div>
          {#if product.alert_quantity}
            <div class="print:dark:bg-white px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">
                {$_('Alert Quantity')}
              </dt>
              <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
                {product.alert_quantity ? format_quantity(product.alert_quantity) : ''}
              </dd>
            </div>
          {/if}
          {#if product.details}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">
                {$_('Details')}
              </dt>
              <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
                {product.details}
              </dd>
            </div>
          {/if}

          <!-- <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-sm font-medium text-dark-500 dark:text-dark-400">Attachments</dt>
            <dd class="mt-1 text-sm sm:mt-0 sm:col-span-2">
              <ul role="list" class="border border-dark-200 dark:border-dark-700 rounded-md divide-y divide-dark-200 dark:divide-dark-700">
                <li class="pl-3 ltr:pr-4 rtl:pl-4 py-3 flex items-center justify-between text-sm">
                  <div class="w-0 flex-1 flex items-center">
                    <svg
                      class="shrink-0 h-5 w-5 text-dark-400"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true">
                      <path
                        fill-rule="evenodd"
                        d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z"
                        clip-rule="evenodd"></path>
                    </svg>
                    <span class="ml-2 flex-1 w-0 truncate"> resume_back_end_developer.pdf </span>
                  </div>
                  <div class="ml-4 shrink-0">
                    <a href="/#" class="font-medium text-primary-600 hover:text-primary-500"> Download </a>
                  </div>
                </li>
                <li class="pl-3 ltr:pr-4 rtl:pl-4 py-3 flex items-center justify-between text-sm">
                  <div class="w-0 flex-1 flex items-center">
                    <svg
                      class="shrink-0 h-5 w-5 text-dark-400"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true">
                      <path
                        fill-rule="evenodd"
                        d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z"
                        clip-rule="evenodd"></path>
                    </svg>
                    <span class="ml-2 flex-1 w-0 truncate"> coverletter_back_end_developer.pdf </span>
                  </div>
                  <div class="ml-4 shrink-0">
                    <a href="/#" class="font-medium text-primary-600 hover:text-primary-500"> Download </a>
                  </div>
                </li>
              </ul>
            </dd>
          </div> -->
        </dl>
      </div>
    </div>
  </div>
</div>
