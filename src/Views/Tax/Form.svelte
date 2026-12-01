<script lang="ts">
import { pop } from 'svelte-spa-router';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Tax } from '@models/Tax';
import { createEventDispatcher, onMount } from 'svelte';

import { _tax } from '@stores/Tax';
import { AppUser } from '@stores/AppUser';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { _ } from '@app/i18n';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

export let tax: any;
let form_errors = {};

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
});
async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Tax(), tax)).then(errors => {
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

  if (!Object.keys(form_errors).length) {
    let res = tax.id ? await _tax.$update(tax.id, tax) : await _tax.$create(tax);
    if (res.id) {
      notifications.success($_('Success!'), $_('Tax has been saved.'));
      done();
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
    <h1 class="text-lg font-medium leading-6 sm:truncate">{tax.id ? 'Edit Tax' : 'Add New Tax'}</h1>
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
          <p class="mt-1 text-sm">{$_('Please fill the form to add new tax.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={tax.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="code" class="label"> {$_('Code')} </label>
              <div class="mt-1">
                <input type="text" bind:value={tax.code} name="code" id="code" class="input" />
              </div>
              <FormError errors={form_errors} key="code" />
            </div>

            <div class="sm:col-span-3">
              <label for="rate" class="label"> {$_('Rate')} </label>
              <div class="mt-1">
                <input type="number" bind:value={tax.rate} step="0.01" name="rate" id="rate" class="input" />
              </div>
              <FormError errors={form_errors} key="rate" />
            </div>

            <div class="sm:col-span-3">
              <label for="code" class="label"> {$_('Type')} </label>
              <div class="mt-1">
                <select bind:value={tax.type} name="type" id="type" class="input">
                  <option value="fixed">{$_('Fixed')}</option>
                  <option value="percentage">{$_('Percentage')}</option>
                </select>
              </div>
              <FormError errors={form_errors} key="type" />
            </div>
            <div class="sm:col-span-6">
              <div class="relative flex items-start pb-2">
                <div class="flex items-center h-5">
                  <input type="checkbox" bind:checked={tax.state} id="state" name="state" class="checkbox" />
                </div>
                <div class="ltr:ml-3 rtl:mr-3 text-sm">
                  <label for="state" class="font-medium text-dark-700 dark:text-dark-300">
                    {$_('This is state level tax')}
                  </label>
                </div>
              </div>

              {#if tax.state}
                <div transition:fly|global={{ y: -20, duration: 200 }} class="relative flex items-start pb-2">
                  <div class="flex items-center h-5">
                    <input type="checkbox" bind:checked={tax.same} id="same" name="same" class="checkbox" />
                  </div>
                  <div class="ltr:ml-3 rtl:mr-3 text-sm">
                    <label for="same" class="font-medium text-dark-700 dark:text-dark-300">
                      {$_('Apply to same state customers, if unchecked then other states')}
                    </label>
                  </div>
                </div>
              {/if}

              <!-- <div class="relative flex items-start pb-2">
                <div class="flex items-center h-5">
                  <input type="checkbox" bind:checked="{tax.compound}" id="compound" name="compound" class="checkbox" />
                </div>
                <div class="ltr:ml-3 rtl:mr-3 text-sm">
                  <label for="compound" class="font-medium text-dark-700 dark:text-dark-300">
                    {$_('This is compound tax (apply it after total with other taxes)')}
                  </label>
                </div>
              </div> -->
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
