<script lang="ts">
import SveltyPicker from 'svelty-picker';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import { _state } from '@stores/AppState';
import Select from '@shared/Select.svelte';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';

const close = () => dispatch('close');
const dispatch = createEventDispatcher();
const update = form => dispatch('update', form);

export let form;
let user = null;
let form_errors: {};
let loading = false;
let customer = null;
let supplier = null;
export let users = [];
export let report = null;
export let customers = [];
export let suppliers = [];

onMount(() => {
  if (form.customer) {
    customer = customers.find(c => c.id == form.customer);
  }
  if (form.supplier) {
    supplier = suppliers.find(c => c.id == form.supplier);
  }
  if (form.user) {
    user = users.find(c => c.id == form.user);
  }
});
</script>

<div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
  {#if report != 'customer' && report != 'supplier'}
    <div class="sm:col-span-3">
      <label for="reference" class="label"> {$_('Reference')} </label>
      <div class="mt-1">
        <input type="text" bind:value="{form.reference}" autocomplete="off" name="reference" id="reference" class="input" />
      </div>
      <FormError errors="{form_errors}" key="reference" />
    </div>
  {/if}

  {#if report == 'keepings'}
    <div class="sm:col-span-3">
      <Select
        id="type"
        label="Type"
        bind:value="{form.type}"
        suggestions="{['Return Sale', 'Return Purchase', 'Damage Stock', 'Expired Stock', 'Found Unknown']}" />
      <FormError errors="{form_errors}" key="type" />
    </div>
  {/if}

  {#if report == 'sale' || report == 'purchase'}
    <div class="sm:col-span-3">
      <Select id="status" label="Status" bind:value="{form.status}" suggestions="{['Pending', 'Ordered', 'Completed']}" />
      <FormError errors="{form_errors}" key="status" />
    </div>
  {/if}

  {#if customers && customers.length}
    <div class="sm:col-span-3">
      <Select
        id="customer"
        valueKey="id"
        labelKey="name"
        label="Customer"
        clearable="{true}"
        suggestions="{customers}"
        bind:value="{form.customer}" />
      <FormError errors="{form_errors}" key="customer" />
    </div>
  {/if}

  {#if suppliers && suppliers.length}
    <div class="sm:col-span-3">
      <Select
        id="supplier"
        valueKey="id"
        labelKey="name"
        label="Supplier"
        clearable="{true}"
        suggestions="{suppliers}"
        bind:value="{form.supplier}" />
      <FormError errors="{form_errors}" key="supplier" />
    </div>
  {/if}

  {#if users && users.length}
    <div class="sm:col-span-3">
      <Select id="user" valueKey="id" labelKey="name" label="User" suggestions="{users}" bind:value="{form.user}" />
      <FormError errors="{form_errors}" key="user" />
    </div>
  {/if}

  {#if report == 'payment'}
    <div class="sm:col-span-3">
      <Select
        id="method"
        label="Payment method"
        bind:value="{form.method}"
        suggestions="{[...$_app_settings.payment_methods, 'Gift Card']}" />
      <FormError errors="{form_errors}" key="method" />
    </div>
  {/if}

  {#if report == 'expense'}
    <div class="sm:col-span-3">
      <label for="reference" class="label"> {$_('Company')} </label>
      <div class="mt-1">
        <input type="text" bind:value="{form.company}" autocomplete="off" id="company" class="input" />
      </div>
      <FormError errors="{form_errors}" key="company" />
    </div>
    <div class="sm:col-span-3">
      <label for="reference" class="label"> {$_('Tax Number')} </label>
      <div class="mt-1">
        <input type="text" bind:value="{form.tax_no}" autocomplete="off" id="tax_no" class="input" />
      </div>
      <FormError errors="{form_errors}" key="tax_no" />
    </div>
  {/if}

  <div class="sm:col-span-3">
    <label for="date" class="label"> {$_('Start Date')} </label>
    <div class="mt-1">
      <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value="{form.start_date}" />
    </div>
    <FormError errors="{form_errors}" key="start_date" />
  </div>

  <div class="sm:col-span-3">
    <label for="date" class="label"> {$_('End Date')} </label>
    <div class="mt-1">
      <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value="{form.end_date}" />
    </div>
    <FormError errors="{form_errors}" key="end_date" />
  </div>

  <div class="col-span-full">
    <div class="flex items-center justify-between">
      <button type="button" on:click="{() => update(form)}" class="btn-default ltr:mr-3 rtl:ml-3"> {$_('Get Report')} </button>
      <button type="button" on:click="{close}" class="btn-secondary"> {$_('Cancel')} </button>
    </div>
  </div>
</div>
