<script lang="ts">
import { onMount } from 'svelte';
import Barcode from '@shared/Barcode.svelte';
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
  <div class="border-dark-200 dark:border-dark-700 flex w-full items-center justify-between border-b">
    <div class="w-full overflow-hidden rounded-lg">
      <div class="px-4 py-5 sm:px-6">
        <h3 class="text-lg leading-6 font-medium">
          {$_('Product Data')} ({product.name || ''})
        </h3>
        <p class="text-dark-500 dark:text-dark-400 mt-1 max-w-2xl text-sm">
          {$_('Please review the product details below.')}
        </p>
      </div>
      <div class="border-dark-200 dark:border-dark-700 border-t">
        <dl class="bg-stripe w-full">
          {#if product.photo}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
              <dd class="col-span-full mt-1 flex items-center justify-center text-sm sm:mt-0">
                <img src={URL.createObjectURL(product.photo)} alt={product.code} class="rounded-md" />
              </dd>
            </div>
          {/if}
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
            <!-- <dt class="text-sm font-medium text-dark-500 dark:text-dark-400"></dt> -->
            <dd class="col-span-full mt-1 text-sm sm:mt-0">
              <span class="flex items-center justify-around">
                <div id="barcode-container" class="h-[80px] overflow-hidden rounded-sm bg-white">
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
                <div id="qr-container" class="h-[80px] w-[80px] overflow-hidden rounded-sm bg-white">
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
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Code')}</dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">{product.code}</dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Name')}</dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">{product.name}</dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Type')}</dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
              {$_(product.type)}
            </dd>
          </div>
          {#if product.type == 'Combo'}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">
                {$_('Items')}
              </dt>
              <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
                {#each product.items as ci, cii}
                  <div class="flex items-center gap-2 rounded-md px-2 py-1">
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
              <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">
                {$_('Quantity')}
              </dt>
              <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
                {format_quantity(product.quantity)}
              </dd>
            </div>
          {/if}
          {#if $AppUser.admin || $AppUser.manager}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
              <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Cost')}</dt>
              <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
                {format_number(product.cost)}
              </dd>
            </div>
          {/if}
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Price')}</dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
              {format_number(product.price)}
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">
              {$_('Category')}
            </dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
              {product.category?.name}
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Unit')}</dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
              {product.unit?.name || ''}
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">{$_('Taxes')}</dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
              {product.taxes?.map(t => t.name).join(', ') || ''}
            </dd>
          </div>
          <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">
              {$_('Tax Method')}
            </dt>
            <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
              {product.tax_method ? $_(product.tax_method) : ''}
            </dd>
          </div>
          {#if product.alert_quantity}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6 print:dark:bg-white">
              <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">
                {$_('Alert Quantity')}
              </dt>
              <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
                {product.alert_quantity ? format_quantity(product.alert_quantity) : ''}
              </dd>
            </div>
          {/if}
          {#if product.details}
            <div class="px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-dark-500 dark:text-dark-400 text-sm font-medium">
                {$_('Details')}
              </dt>
              <dd class="mt-1 text-sm sm:col-span-2 sm:mt-0">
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
