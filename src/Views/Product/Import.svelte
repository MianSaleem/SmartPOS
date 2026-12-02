<script lang="ts">
import { isTauri } from '@tauri-apps/api/core';
// Tauri
import { readFile } from '@tauri-apps/plugin-fs';
import { desktopDir, join } from '@tauri-apps/api/path';

import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { link, push, pop } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import { _unit } from '@stores/Unit';
import { AppUser } from '@stores/AppUser';
import { _state } from '@stores/AppState';
import { Product } from '@models/Product';
import { _product } from '@stores/Product';
import { _category } from '@stores/Category';
import Loading from '@shared/Loading.svelte';
import Boolean from '@app/Shared/Boolean.svelte';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { format_number, format_quantity } from '@helpers/helpers';

let data = [];
let units = [];
let taxes = [];
let imgDir = null;
let saving = false;
let filename = null;
let loading = false;
let categories = [];
let form_errors: {};

onMount(async () => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
  taxes = await _tax.$all();
  units = await _unit.$all();
  categories = await _category.$all();

  // Tauri
  if (isTauri()) {
    imgDir = await join(await desktopDir(), 'product_photos');
  }
});

async function handleSubmit() {
  loading = true;
  form_errors = {};
  const csvFile = document.getElementById('csvFile');

  if (!csvFile.files || !csvFile.files.length || !csvFile.files[0].name.endsWith('.csv')) {
    form_errors = { file: $_('Please select csv file') };
    filename = null;
    return form_errors;
  }

  const input = csvFile.files[0];
  const reader = new FileReader();

  reader.onload = async e => {
    const text = e.target.result;
    const headers = text
      .slice(0, text.indexOf('\n') || text.indexOf('\n'))
      .replace('\r', '')
      .split(',');
    const rows = text
      .slice(text.indexOf('\n') + 1)
      .replace('\r', '')
      .split('\n');

    data = rows
      .filter(r => r)
      .map(row => {
        // const values = row.split(',').map(r => r.toString().trim());
        const values = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(r => r.toString().trim());
        // headers.map((h, i) => (customer[h] = values[i].replace(/^"|"$/g, '')));
        return headers.reduce((object, header, index) => {
          values[index] = values[index].replace(/^"|"$/g, '');
          if (header == 'category') {
            object[header] = categories.find(c => c.name == values[index]);
          } else if (header == 'unit') {
            object[header] = units.find(u => u.name == values[index]);
          } else if (header == 'taxes') {
            object[header] = taxes.filter(t => values[index].includes(t.name));
          } else if (header == 'details') {
            object[header] = values[index] + '';
          } else {
            object[header] = values[index];
          }
          return object;
        }, {});
      });

    for await (let row of data) {
      row.photo = null;
      // Tauri
      if (isTauri()) {
        await readFile(await join(imgDir, row.code + '.jpg'))
          .then(res => {
            let base64String = window.btoa(res.reduce((d, b) => d + String.fromCharCode(b), ''));
            row.photo = { ext: 'jpg', type: 'image/jpg', data: 'data:image/jpg;base64,' + base64String };
          })
          .catch(() => {});
        await readFile(await join(imgDir, row.code + '.png'))
          .then(res => {
            let base64String = window.btoa(res.reduce((d, b) => d + String.fromCharCode(b), ''));
            row.photo = { ext: 'png', type: 'image/png', data: 'data:image/png;base64,' + base64String };
          })
          .catch(() => {});
      }
    }
    loading = false;
  };
  reader.readAsText(input);
}

function prepareAttachment(p, i) {
  if (p.photo) {
    let img = document.getElementById(i + '-' + p.code);
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    var MAX_WIDTH = 300;
    var MAX_HEIGHT = 200;
    var width = img.naturalWidth;
    var height = img.naturalHeight;
    if (width > height) {
      if (width > MAX_WIDTH) {
        height *= MAX_WIDTH / width;
        width = MAX_WIDTH;
      }
    }
    if (height > MAX_HEIGHT) {
      width *= MAX_HEIGHT / height;
      height = MAX_HEIGHT;
    }

    canvas.width = parseInt(width);
    canvas.height = parseInt(height);
    ctx.drawImage(img, 0, 0, width, height);
    let dataurl = canvas.toDataURL(p.photo.type);
    document.getElementById(i + '-' + p.code).src = dataurl;
    return [{ ext: p.photo.ext, type: p.photo.type, data: dataurl }];
  }
  return [];
}

async function saveProducts() {
  let i = 0;
  let nd = [];
  saving = true;
  let failed = 0;
  let created = 0;
  let updated = 0;

  for await (let p of data) {
    let fields = ['category', 'subcategory', 'unit', 'taxes', 'tax_method', 'alt_name', 'details'];
    fields.map(f => {
      p[f] = p[f] || null;
    });
    let pi = data.indexOf(p);
    let product = new Product();
    let na = ['cost', 'price', 'quantity', 'alert_quantity'];
    Object.keys(p).map(k => {
      product[k] = na.includes(k) ? Number(p[k]) : p[k];
    });
    let errors = await validate(product).then(errors => {
      let err = {};
      if (errors.length > 0) {
        errors.map(
          vr =>
            (err[vr.property] = Object.values(vr.constraints)
              .reverse()
              .map(e => e.charAt(0).toUpperCase() + e.slice(1))
              .join('<br />'))
        );
      }
      product.errors = err;
      return err;
    });

    if (!Object.keys(errors).length) {
      product.table = 'products';
      let exists = await _product.$findByCode(product.code, true);
      const attacments = prepareAttachment(product, pi); // product.photo ? [product.photo] : [];
      delete product.photo;
      if (exists) {
        let res = await _product.$update(exists.id, { ...product, id: exists.id, rev: exists.rev }, attacments);
        if (res.id) {
          updated++;
          product.ok = true;
        } else {
          failed++;
          product.ok = false;
        }
      } else {
        let res = await _product.$create(product, attacments);
        if (res.id) {
          created++;
          product.ok = true;
        } else {
          failed++;
          product.ok = false;
        }
      }
      product.photo = attacments.length ? attacments[0] : null;
    } else {
      failed++;
      product.ok = false;
    }
    nd[i] = product;
    i++;
  }

  if (updated) {
    saving = false;
    notifications.success($_('Success!'), updated + ' ' + $_('Products have been updated.'));
  }
  if (created) {
    notifications.success($_('Success!'), created + ' ' + $_('Products have been saved.'));
    saving = false;
  }
  if (failed) {
    notifications.error($_('Error!'), failed + ' ' + $_('Products were not saved.'));
    data = [...nd];
  } else {
    push('/products');
  }
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Import Products')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1 py-2">
      <h1 class="text-lg leading-6 font-medium sm:truncate">{$_('Import Products')}</h1>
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
      <a use:link href="/products" class="btn-secondary order-0 sm:order-1 sm:ml-3"> {$_('Products')} </a>
      <a use:link href="/products/add" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </a>
      <!-- <button on:click="{() => (showForm = true)}" type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </button> -->
    </div>
  </div>
  {#if $_state.db_mode == 'local'}
    <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-dark-200 dark:divide-dark-700 divide-y">
      <div class="px-6 py-4">
        <pre
          class="dark:border-dark-700 mt-2 rounded-md border px-3 py-2 font-mono text-sm font-bold wrap-break-word whitespace-pre-wrap">type,code,name,symbology,cost,price,quantity,alert_quantity,category,unit,taxes,tax_method,alt_name,details
Standard,TP01,Test Product 1,CODE128,11,18,10,,Drinks,Piece,SST,Inclusive,,
Standard,TP02,Test Product 2,CODE128,12,20,10,,Drinks,Piece,SST,Inclusive,,</pre>
        <p class="mt-1 text-sm">
          {$_('Please select CSV file to import products.')}
        </p>
        <div class="mt-6 flex items-stretch gap-4">
          <label
            class="bg-dark-100 dark:bg-dark-900 hover:text-dark-700 text-primary-6-primary-ition-all flex flex-1 items-center gap-2 rounded-md px-6 py-3 duration-150 dark:hover:text-white"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="-ml-1 h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                clip-rule="evenodd"
              ></path>
            </svg>
            {#if filename}
              <span>{filename}</span>
            {:else}
              <span>{$_('Select')}</span>
            {/if}
            <input
              type="file"
              name="file"
              id="csvFile"
              accept=".csv"
              class="hidden"
              on:change={e => (filename = e.target.value.replace(/^.*[\\\/]/, ''))}
            />
          </label>
          <button type="submit" class="btn-default flex items-center">
            {$_('Read')}
          </button>
        </div>
        <FormError errors={form_errors} key="file" />
      </div>
    </form>
  {:else}
    <p class="px-6 py-4">{$_('Only available in desktop application.')}</p>
  {/if}

  {#if data && data.length}
    <div class="flex flex-col">
      <div class="-my-2 overflow-x-auto">
        <div class="inline-block min-w-full py-2 align-middle sm:px-6">
          <div class="border-dark-200 dark:border-dark-700 overflow-hidden border sm:rounded-lg">
            {#if loading}
              <Loading height="h-96" />
            {:else}
              <table class="min-w-full">
                <thead class="bg-dark-50 dark:bg-dark-900 border-dark-200 dark:border-dark-700 border-b print:dark:bg-white">
                  <tr>
                    <th
                      scope="col"
                      class="text-dark-500 dark:text-dark-400 px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right"
                    >
                      {$_('Product')}
                    </th>
                    <th
                      scope="col"
                      class="text-dark-500 dark:text-dark-400 px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right"
                    >
                      {$_('Data')}
                    </th>
                    <th
                      scope="col"
                      class="text-dark-500 dark:text-dark-400 px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right"
                    >
                      {$_('Relations')}
                    </th>
                    <th
                      scope="col"
                      class="text-dark-500 dark:text-dark-400 w-8 px-6 py-3 text-xs font-medium tracking-wider uppercase ltr:text-left rtl:text-right"
                    >
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-dark-200 dark:divide-dark-700 divide-y">
                  {#each data as row, index}
                    <tr class={row.ok === false ? 'bg-error-100 dark:bg-error-900' : 'dark:bg-dark-800 bg-white print:dark:bg-white'}>
                      <td class="px-6 py-4 text-sm whitespace-nowrap">
                        <div class="flex items-center gap-2">
                          {#if row.photo}
                            <div
                              class="flex h-16 w-16 items-center justify-start overflow-hidden rounded-md focus:ring-0 focus:outline-hidden"
                            >
                              <img id="{index}-{row.code}" src={row.photo?.data} alt={row.code} class="rounded-md" />
                            </div>
                          {/if}
                          <div>
                            <div class="flex gap-2">
                              {row.name || ''}
                              {@html row.type == 'Standard'
                                ? '<span class="inline-flex items-center px-2 py-px ltr:ml-1 rtl:mr-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">ST</span>'
                                : ''}
                            </div>
                            <div>{row.code || ''} ({row.symbology || ''})</div>
                            <div>{row.alt_name || ''}</div>
                          </div>
                        </div>
                      </td>
                      <td class="px-6 py-4 text-sm whitespace-nowrap">
                        <div>
                          <span class="text-dark-500 dark:text-dark-400">{$_('Quantity')}:</span>
                          {format_quantity(row.quantity) || 0}
                        </div>
                        <div><span class="text-dark-500 dark:text-dark-400">{$_('Cost')}:</span> {format_number(row.cost) || 0}</div>
                        <div><span class="text-dark-500 dark:text-dark-400">{$_('Price')}:</span> {format_number(row.price) || 0}</div>
                      </td>
                      <td class="px-6 py-4 text-sm whitespace-nowrap">
                        {#if row.category}
                          <div><span class="text-dark-500 dark:text-dark-400">{$_('Category')}:</span> {row.category?.name}</div>
                        {/if}
                        {#if row.unit}
                          <div><span class="text-dark-500 dark:text-dark-400">{$_('Unit')}:</span> {row.unit?.name}</div>
                        {/if}
                        {#if row.taxes && row.taxes.length}
                          <div>
                            <span class="text-dark-500 dark:text-dark-400">{$_('Taxes')}:</span>
                            {row.taxes?.map(t => t.name).join(', ') || ''}
                            {row.tax_method ? ' (' + $_(row.tax_method) + ')' : ''}
                          </div>
                        {/if}
                      </td>
                      <td class="px-6 py-4 text-sm whitespace-nowrap">
                        {#if row.ok === true || row.ok === false}
                          <Boolean value={row.ok} />
                        {/if}
                      </td>
                    </tr>
                    {#if row.ok === false}
                      <tr class="bg-error-200 dark:bg-error-800 border-0">
                        <td colspan="100" class="text-error-800 dark:text-error-200 border-0 px-6 py-4">
                          <div class="flex items-start">
                            <div class="whitespace-nowrap">{row.name}:</div>
                            <div class="ml-1">
                              {#each Object.values(row.errors).flatMap(e => String(e).split(/<br\s*\/?>/)) as line}<div>{line}</div>{/each}
                            </div>
                          </div>
                        </td>
                      </tr>
                    {/if}
                  {/each}
                </tbody>
              </table>
            {/if}
          </div>
        </div>
      </div>
    </div>
    <div class="px-6 py-4">
      <button type="button" disabled={saving} on:click={() => saveProducts()} class="btn-default relative w-full">
        {$_('Save')}
        {#if saving}
          <Loading imageOnly size="absolute top-0 my-2 ltr: right-2 rtl:left-2 ltr:ml-4 rtl:mr-4 w-5 h-5" />
        {/if}
      </button>
    </div>
  {/if}
</div>
