<script lang="ts">
import { pop } from 'svelte-spa-router';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Unit } from '@models/Unit';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { _unit } from '@stores/Unit';
import { AppUser } from '@stores/AppUser';
import { SubUnit } from '@models/SubUnit';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
// Passes the save result ({ id, rev }) so embedding forms (e.g. Product) can select the unit.
const done = (saved?: any) => dispatch('done', saved);

export let unit: any;
let form_errors = {};
let subunit_errors = [];

onMount(() => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
});

function addSubunit() {
  unit.subunits = [...unit.subunits, new SubUnit()];
}

function removeSubunit(i) {
  unit.subunits.splice(i, 1);
  unit.subunits = [...unit.subunits];
}

async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Unit(), unit)).then(errors => {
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

  subunit_errors = unit.subunits.map(async s => {
    // class-validator only validates class instances; stored records are plain objects (see Category/Form)
    let subunit = await validate(Object.assign(new SubUnit(), s)).then(errors => {
      let subunit = {};
      if (errors.length > 0) {
        errors.map(
          vr =>
            (subunit[vr.property] = Object.values(vr.constraints)
              .reverse()
              .map(e => e.charAt(0).toUpperCase() + e.slice(1))
              .join('<br>'))
        );
      }
      return subunit;
    });
    return subunit;
  });
  subunit_errors = await Promise.all(subunit_errors).then(async values => values);
  let error = subunit_errors.find(e => {
    if (Object.keys(e).length) {
      return true;
    }
  });

  if (!error && !Object.keys(form_errors).length) {
    let res = unit.id ? await _unit.$update(unit.id, unit) : await _unit.$create(unit);
    if (res.id) {
      notifications.success($_('Success!'), $_('Unit has been saved.'));
      done(res);
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<!-- <svelte:head>
  <title>{unit.id ? 'Edit Unit' : 'Add New Unit'} - {window.app_title}</title>
</svelte:head> -->

<div class="relative z-40 -m-6 flex-1 focus:outline-hidden">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4">
    <h1 class="text-lg leading-6 font-medium sm:truncate">{unit.id ? 'Edit Unit' : 'Add New Unit'}</h1>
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
          <p class="mt-1 text-sm">{$_('Please fill the form to add new unit.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input type="text" bind:value={unit.name} name="name" id="name" class="input" />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="code" class="label"> {$_('Code')} </label>
              <div class="mt-1">
                <input type="text" bind:value={unit.code} name="code" id="code" class="input" />
              </div>
              <FormError errors={form_errors} key="code" />
            </div>
          </div>

          {#each unit.subunits as subunit, index}
            <div class="mt-6">
              <span class="bg-dark-100 dark:bg-dark-800 mt-12 rounded-md p-1 px-3 py-2 ltr:ml-3 rtl:mr-2 print:dark:bg-white">
                <h3 class="inline-flex items-center">
                  <span class="ltr:mr-2 rtl:ml-2">{$_('Subunit_x', { x: index + 1 })}</span>
                  <button
                    aria-label={$_('Remove')}
                    type="button"
                    class="focus:ring-0 focus:outline-hidden"
                    on:click={() => {
                      removeSubunit(index);
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      class="h-4 w-5 ltr:-mr-1 ltr:pr-1 rtl:-ml-1 rtl:pl-1"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </button>
                </h3>
              </span>

              <div
                class="border-dark-200 dark:border-dark-800 -mt-3 grid grid-cols-1 gap-x-4 gap-y-6 rounded-lg border px-4 pt-8 pb-4 sm:grid-cols-6"
              >
                <div class="sm:col-span-3">
                  <label for="name" class="label"> {$_('Name')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value={subunit.name} name="name" id="name" class="input" />
                  </div>
                  <FormError errors={subunit_errors && subunit_errors[index] ? subunit_errors[index] : {}} key="name" />
                </div>

                <div class="sm:col-span-3">
                  <label for="code" class="label"> {$_('Code')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value={subunit.code} name="code" id="code" class="input" />
                  </div>
                  <FormError errors={subunit_errors && subunit_errors[index] ? subunit_errors[index] : {}} key="code" />
                </div>

                <div class="sm:col-span-3">
                  <label for="conversion_operator" class="label"> {$_('Conversion Operator')} </label>
                  <div class="mt-1">
                    <select bind:value={subunit.conversion_operator} id="conversion_operator" name="conversion_operator" class="input">
                      <option value=""></option>
                      <option value="+">{$_('Plus')} (+)</option>
                      <option value="-">{$_('Minus')} (-)</option>
                      <option value="*">{$_('Multiply')} (*)</option>
                      <option value="/">{$_('Divide')} (/)</option>
                    </select>
                    <!-- <input
                      type="text"
                      bind:value="{subunit.conversion_operator}"
                      name="conversion_operator"
                      id="conversion_operator"
                      class="input" /> -->
                  </div>
                  <FormError errors={subunit_errors && subunit_errors[index] ? subunit_errors[index] : {}} key="conversion_operator" />
                </div>

                <div class="sm:col-span-3">
                  <label for="conversion_value" class="label"> {$_('Conversion Value')} </label>
                  <div class="mt-1">
                    <input type="text" bind:value={subunit.conversion_value} name="conversion_value" id="conversion_value" class="input" />
                  </div>
                  <FormError errors={subunit_errors && subunit_errors[index] ? subunit_errors[index] : {}} key="conversion_value" />
                </div>
                {#if unit.name && subunit.conversion_operator && subunit.conversion_value && subunit.name}
                  <div class="bg-dark-100 dark:bg-dark-800 col-span-full rounded-md p-2 font-mono text-sm print:dark:bg-white">
                    {subunit.name} = {unit.name}
                    {subunit.conversion_operator}
                    {subunit.conversion_value}
                  </div>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      </div>

      <div class="-mx-6 px-6 py-4">
        <div class="flex justify-between">
          <button type="button" class="btn-secondary" on:click={addSubunit}> {$_('Add Subunit')} </button>
          <div class="flex justify-end">
            <button type="button" class="btn-secondary" on:click={close}> {$_('Cancel')} </button>
            <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</div>
