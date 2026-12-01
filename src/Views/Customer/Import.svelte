<script lang="ts">
import { onMount } from 'svelte';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { info, error } from '@tauri-apps/plugin-log';
import { link, push, pop } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _state } from '@stores/AppState';
import { Customer } from '@models/Customer';
import { _customer } from '@stores/Customer';
import Loading from '@shared/Loading.svelte';
import Boolean from '@app/Shared/Boolean.svelte';
import { format_number } from '@helpers/helpers';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import countries from '@helpers/countries_states.json';

let data = [];
let state: {};
let country: {};
let saving = false;
let customers = [];
let filename = null;
let loading = false;
let form_errors: {};

onMount(async () => {});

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
      .map(r => {
        let customer = {};
        // const values = r.split(',').map(r => r.toString().trim());
        const values = r.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(r => r.toString().trim());
        headers.map((h, i) => (customer[h] = values[i].replace(/^"|"$/g, '')));
        if (customer?.country || customer?.state) {
          let c = countries.find(c => c.name == customer.country);
          let s = c?.states.find(s => s.name == customer.state);
          customer.country = c?.iso2;
          customer.state_name = s?.name;
          customer.state = s?.state_code;
          customer.country_name = c?.name;
        }
        customer.due_limit = customer?.due_limit && customer.due_limit > 0 ? Number(customer.due_limit) : 0;
        customer.name = customer?.name || null;
        customer.company = customer?.company || null;
        customer.email = customer?.email || null;
        customer.phone = customer?.phone || null;
        customer.address = customer?.address || null;

        return customer;
      });

    loading = false;
  };
  reader.readAsText(input);
}

async function saveCustomers() {
  let i = 0;
  let nd = [];
  saving = true;
  let failed = 0;
  let created = 0;
  let updated = 0;

  for await (let c of data) {
    let customer = new Customer();
    customer.fromObject(c);
    let errors = await validate(customer).then(errors => {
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
      customer.errors = err;
      return err;
    });

    if (!Object.keys(errors).length) {
      let exists = await _customer.$findByPhone(customer.phone, true).catch(error);
      if (exists) {
        let res = await _customer.$update(exists.id, { ...customer, id: exists.id, rev: exists.rev, account: exists.account });
        updated++;
      } else {
        customer.table = 'customers';
        let res = await _customer.$create(customer);
        if (res.id) {
          created++;
          customer.ok = true;
        } else {
          failed++;
          customer.ok = false;
        }
      }
    } else {
      failed++;
      customer.ok = false;
    }
    nd[i] = customer;
    i++;
  }

  if (updated) {
    saving = false;
    notifications.success($_('Success!'), updated + ' ' + $_('Customers have been updated.'));
  }
  if (created) {
    notifications.success($_('Success!'), created + ' ' + $_('Customers have been saved.'));
    saving = false;
  }
  if (failed) {
    notifications.error($_('Error!'), failed + ' ' + $_('Customers were not saved.'));
    data = [...nd];
  } else {
    push('/customers');
  }
}

function print() {
  window.print();
}
</script>

<svelte:head>
  <title>{$_('Import Customers')} - {window.app_title}</title>
</svelte:head>

<div in:fly|global={{ duration: 200, y: 25, delay: 100 }} out:fly|global={{ duration: 100, y: 25 }} class="page" id="page">
  <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0 py-2">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Import Customers')}</h1>
    </div>
    <div class="flex ltr:ml-4 rtl:mr-4 print:hidden print:dark:hidden">
      <!-- <button
        type="button"
        on:click="{() => print()}"
        class="rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500 px-2 py-1">
        <span class="sr-only">{$_('Print')}</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
            clip-rule="evenodd"></path>
        </svg>
      </button> -->
      <a use:link href="/customers" class="order-0 btn-secondary sm:order-1 sm:ml-3"> {$_('Customers')} </a>
      <!-- <button on:click="{() => (showForm = true)}" type="button" class="order-0 btn-default sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Create')} </button> -->
    </div>
  </div>
  {#if $_state.db_mode == 'local'}
    <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-y divide-dark-200 dark:divide-dark-700">
      <div class="py-4 px-6">
        <pre
          class="font-mono border dark:border-dark-700 text-xs font-bold rounded-md mt-2 py-2 px-3 whitespace-pre-wrap">name,company,phone,email,address,state,country
Mr. Ajay Kumar,Ajay Holdings Inc.,+9110112233,customer1@example.com,"817, Kundewalan Chowk",New Delhi,India
Mr. Ng Lee,,+60101122333,customer2@example.com,"155, Jalan Haruan 2/19, Seremban",Negeri Sembilan,Malaysia</pre>
        <p class="mt-5 text-sm">
          {$_('Please select CSV file to import customers.')}
        </p>
        <div class="flex items-stretch gap-4 mt-6">
          <label
            class="flex-1 flex items-center gap-2 px-6 py-3 bg-dark-100 dark:bg-dark-900 rounded-md hover:text-dark-700 dark:hover:text-white text-primary-6-primary-ition-all duration-150"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 -ml-1" viewBox="0 0 20 20" fill="currentColor">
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
      <div class="-my-2">
        <div class="py-2 align-middle inline-block min-w-full sm:px-6">
          <div class="overflow-hidden border border-dark-200 dark:border-dark-700 sm:rounded-lg">
            {#if loading}
              <Loading height="h-96" />
            {:else}
              <table class="min-w-full">
                <thead class="bg-dark-50 dark:bg-dark-900 print:dark:bg-white border-b border-dark-200 dark:border-dark-700">
                  <tr>
                    <th
                      scope="col"
                      class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider"
                    >
                      {$_('Customer')}
                    </th>
                    <th
                      scope="col"
                      class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider"
                    >
                      {$_('Due Limit')}
                    </th>
                    <th
                      scope="col"
                      class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider"
                    >
                      {$_('Contact')}
                    </th>
                    <th
                      scope="col"
                      colspan="3"
                      class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider"
                    >
                      {$_('Address')}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-dark-200 dark:divide-dark-700">
                  {#each data as row, index}
                    <tr class={row.ok === false ? 'bg-error-100 dark:bg-error-900' : 'bg-white dark:bg-dark-800 print:dark:bg-white'}>
                      <td class="px-6 py-4 text-sm">
                        <div>
                          {row.name || ''}
                        </div>
                        {#if row.company}
                          <div>({row.company || ''})</div>
                        {/if}
                      </td>
                      <td class="px-6 py-4 text-sm text-right">
                        {format_number(row.due_limit || 0)}
                      </td>
                      <td class="px-6 py-4 text-sm">
                        <div>
                          {row.phone || ''}
                        </div>
                        {#if row.email}
                          <div>{row.email || ''}</div>
                        {/if}
                      </td>
                      <td class="px-6 py-4 text-sm">
                        <div>
                          {row.address || ''}
                        </div>
                        <div>
                          {#if row.state_name}
                            {row.state_name || ''}
                          {/if}
                          {#if row.country_name}
                            {row.country_name || ''}
                          {/if}
                        </div>
                      </td>
                      <td class="px-6 py-4 text-sm">
                        {#if row.ok === true || row.ok === false}
                          <Boolean value={row.ok} />
                        {/if}
                      </td>
                    </tr>
                    {#if row.ok === false}
                      <tr class="bg-error-200 dark:bg-error-800 border-0">
                        <td colspan="100" class="text-error-800 dark:text-error-200 border-0 px-6 py-4">
                          <div class="flex items-start">
                            <div class="">{row.name}:</div>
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
      <button type="button" disabled={saving} on:click={() => saveCustomers()} class="btn-default relative w-full">
        {$_('Save')}
        {#if saving}
          <Loading imageOnly size="absolute top-0 my-2 ltr: right-2 rtl:left-2 ltr:ml-4 rtl:mr-4 w-5 h-5" />
        {/if}
      </button>
    </div>
  {/if}
</div>
