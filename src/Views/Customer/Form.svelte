<script lang="ts">
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Customer } from '@models/Customer';
import { createEventDispatcher } from 'svelte';

import { _ } from '@app/i18n';
import Select from '@shared/Select.svelte';
import { _customer } from '@stores/Customer';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import countries from '@helpers/countries_states.json';
import CountryOption from '@shared/CountryOption.svelte';
import { _order_customer_event } from '@stores/OrderData';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
// Passes the save result ({ id, rev }) so embedding forms (e.g. Sale) can select the customer.
const done = (saved?: any) => dispatch('done', saved);

let form_errors: {};
export let pos = false;
export let customer: any;

// Resolved before the Country/State selects mount so they show the value. New customers default to
// the store's country/state from Settings (they were shown as empty before and never saved).
let country: any = countries.find(c => c.iso2 == (customer.country || $_app_settings?.country));
let state: any = country?.states.find(s => s.state_code == (customer.state || $_app_settings?.state));
if (!customer.id) {
  customer.country = customer.country || country?.iso2 || null;
  customer.state = customer.state || state?.state_code || null;
}

async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Customer(), customer)).then(errors => {
    form_errors = {};
    if (errors.length > 0) {
      errors.map(
        vr =>
          (form_errors[vr.property] = Object.values(vr.constraints)
            .reverse()
            .map(e => e.charAt(0).toUpperCase() + e.slice(1))
            .join('<br>'))
      );
    }

    return form_errors;
  });
  await notifyUnshownErrors(form_errors);

  let exists = await _customer.$findByPhone(customer.phone, true);
  if (exists) {
    if (!customer.id) {
      form_errors = { phone: $_('Phone is already exists') };
      Array.from(document.querySelectorAll('.modal')).pop()?.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return form_errors;
    } else {
      let vp = await _customer.$get(customer.id);
      if (vp.phone != customer.phone) {
        form_errors = { phone: $_('Phone is already exists') };
        Array.from(document.querySelectorAll('.modal')).pop()?.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }
  }

  if (!Object.keys(form_errors).length) {
    // Country and state are optional; reading .name on a missing one threw and the save silently stopped.
    let c = countries.find(c => c.iso2 == customer.country);
    let s = c?.states.find(s => s.state_code == customer.state);
    customer.state_name = s?.name ?? null;
    customer.country_name = c?.name ?? null;
    let res = customer.id ? await _customer.$update(customer.id, customer) : await _customer.$create(customer);
    if (res.id) {
      notifications.success($_('Success!'), $_('Customer has been saved.'));
      if (pos) {
        let event = { detail: res.id };
        _order_customer_event.update(() => event);
      }
      done(res);
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<div class="-m-6 relative z-40 flex-1 focus:outline-hidden">
  <div class="flex items-center justify-between border-b border-dark-200 dark:border-dark-700 py-4 px-6">
    <h1 class="text-lg font-medium leading-6 sm:truncate">
      {customer.id ? 'Edit Customer' : 'Add New Customer'}
    </h1>
    <button
      type="button"
      on:click={close}
      class="bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
    >
      <span class="sr-only">{$_('Close')}</span>
      <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
      </svg>
    </button>
  </div>

  <div class="pt-4 px-4 sm:px-6">
    <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-y divide-dark-200 dark:divide-dark-700">
      <div class="pb-6 divide-y divide-dark-200 dark:divide-dark-700">
        <div>
          <p class="mt-1 text-sm">{$_('Please fill the form to add new customer.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={customer.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="company" class="label"> {$_('Company')} </label>
              <div class="mt-1">
                <input type="text" bind:value={customer.company} name="company" id="company" class="input" />
              </div>
              <FormError errors={form_errors} key="company" />
            </div>

            <div class="sm:col-span-3">
              <label for="phone" class="label"> {$_('Phone')} </label>
              <div class="mt-1">
                <input type="text" bind:value={customer.phone} name="phone" id="phone" class="input" />
              </div>
              <FormError errors={form_errors} key="phone" />
            </div>

            <div class="sm:col-span-3">
              <label for="email" class="label"> {$_('Email Address')} </label>
              <div class="mt-1">
                <input type="text" bind:value={customer.email} name="email" id="email" class="input" />
              </div>
              <FormError errors={form_errors} key="email" />
            </div>

            <div class="sm:col-span-6">
              <label for="address" class="label"> {$_('Address')} </label>
              <div class="mt-1">
                <input type="text" bind:value={customer.address} name="address" id="address" class="input" />
              </div>
              <FormError errors={form_errors} key="address" />
            </div>

            <div class="sm:col-span-3">
              <Select
                id="country"
                name="country"
                label="Country"
                labelKey="name"
                valueKey="iso2"
                searchable={true}
                suggestions={countries}
                value={customer.country}
                on:update={e => {
                  customer.state = null;
                  country = e.detail;
                  customer.country = e.detail.iso2;
                }}
              />
              <FormError errors={form_errors} key="country" />
            </div>
            {#if customer?.id ? customer?.state && country : true}
              <div class="sm:col-span-3">
                <Select
                  id="state"
                  name="state"
                  label="State"
                  labelKey="name"
                  searchable={true}
                  valueKey="state_code"
                  bind:value={customer.state}
                  suggestions={country?.states || []}
                />
                <FormError errors={form_errors} key="state" />
              </div>
            {/if}

            <div class="sm:col-span-3">
              <label for="due_limit" class="label"> {$_('Due Limit')} </label>
              <div class="mt-1">
                <input type="number" bind:value={customer.due_limit} name="due_limit" id="due_limit" class="input" />
              </div>
              <FormError errors={form_errors} key="due_limit" />
            </div>
          </div>
        </div>
      </div>

      <div class="-mx-6 py-4 px-6">
        <div class="flex justify-end">
          <button type="button" class="btn-secondary" on:click={close}> {$_('Cancel')} </button>
          <button type="submit" class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Save')} </button>
        </div>
      </div>
    </form>
  </div>
</div>
