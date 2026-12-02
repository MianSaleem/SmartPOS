<script lang="ts">
import { pop } from 'svelte-spa-router';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Supplier } from '@models/Supplier';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { AppUser } from '@stores/AppUser';
import Select from '@shared/Select.svelte';
import { _supplier } from '@stores/Supplier';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import countries from '@helpers/countries_states.json';
import CountryOption from '@shared/CountryOption.svelte';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
// Passes the save result ({ id, rev }) so embedding forms (e.g. Purchase, Payment) can select the supplier.
const done = (saved?: any) => dispatch('done', saved);

let form_errors: {};
export let supplier: any;
const getOptionLabel = option => option.name;
const getSelectionLabel = option => option.name;

// Resolved before the Country/State selects mount so they show the value. New suppliers default to
// the store's country/state from Settings (they were shown as empty before and never saved).
let country: any = countries.find(c => c.iso2 == (supplier.country || $_app_settings?.country));
let state: any = country?.states.find(s => s.state_code == (supplier.state || $_app_settings?.state));
if (!supplier.id) {
  supplier.country = supplier.country || country?.iso2 || null;
  supplier.state = supplier.state || state?.state_code || null;
}

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
});

async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Supplier(), supplier)).then(errors => {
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

  // Phone must be unique among suppliers (same rule as customers); the edited supplier itself is skipped.
  if (!form_errors.phone && (await _supplier.$findByPhone(supplier.phone, false, supplier.id))) {
    form_errors = { ...form_errors, phone: $_('Phone is already exists') };
  }

  if (!Object.keys(form_errors).length) {
    // Country and state are optional; reading .name on a missing one threw and the save silently stopped.
    let c = countries.find(c => c.iso2 == supplier.country);
    let s = c?.states.find(s => s.state_code == supplier.state);
    supplier.state_name = s?.name ?? null;
    supplier.country_name = c?.name ?? null;
    let res = supplier.id ? await _supplier.$update(supplier.id, supplier) : await _supplier.$create(supplier);
    if (res.id) {
      notifications.success($_('Success!'), $_('Supplier has been saved.'));
      done(res);
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<div class="relative z-40 -m-6 flex-1 focus:outline-hidden">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4">
    <h1 class="text-lg leading-6 font-medium sm:truncate">
      {supplier.id ? 'Edit Supplier' : 'Add New Supplier'}
    </h1>
    <button
      type="button"
      on:click={close}
      class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
    >
      <span class="sr-only">{$_('Close')}</span>
      <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
      </svg>
    </button>
  </div>

  <div class="px-4 pt-4 sm:px-6">
    <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-dark-200 dark:divide-dark-700 divide-y">
      <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
        <div>
          <p class="mt-1 text-sm">{$_('Please fill the form to add new supplier.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={supplier.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="company" class="label"> {$_('Company')} </label>
              <div class="mt-1">
                <input type="text" bind:value={supplier.company} name="company" id="company" class="input" />
              </div>
              <FormError errors={form_errors} key="company" />
            </div>

            <div class="sm:col-span-3">
              <label for="phone" class="label"> {$_('Phone')} </label>
              <div class="mt-1">
                <input type="text" bind:value={supplier.phone} name="phone" id="phone" class="input" />
              </div>
              <FormError errors={form_errors} key="phone" />
            </div>

            <div class="sm:col-span-3">
              <label for="email" class="label"> {$_('Email Address')} </label>
              <div class="mt-1">
                <input type="text" bind:value={supplier.email} name="email" id="email" class="input" />
              </div>
              <FormError errors={form_errors} key="email" />
            </div>

            <div class="sm:col-span-6">
              <label for="address" class="label"> {$_('Address')} </label>
              <div class="mt-1">
                <input type="text" bind:value={supplier.address} name="address" id="address" class="input" />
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
                value={supplier.country}
                on:update={e => {
                  supplier.state = null;
                  country = e.detail;
                  supplier.country = e.detail.iso2;
                }}
              />
              <FormError errors={form_errors} key="country" />
            </div>
            {#if supplier?.id ? supplier?.state && country : true}
              <div class="sm:col-span-3">
                <Select
                  id="state"
                  name="state"
                  label="State"
                  labelKey="name"
                  searchable={true}
                  valueKey="state_code"
                  bind:value={supplier.state}
                  suggestions={country?.states || []}
                />
                <FormError errors={form_errors} key="state" />
              </div>
            {/if}
          </div>
        </div>
      </div>

      <div class="-mx-6 px-6 py-4">
        <div class="flex justify-end">
          <button type="button" class="btn-secondary" on:click={close}> {$_('Cancel')} </button>
          <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
        </div>
      </div>
    </form>
  </div>
</div>
