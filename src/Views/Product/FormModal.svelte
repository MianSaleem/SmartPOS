<script lang="ts">
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Product } from '@models/Product';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import { _unit } from '@stores/Unit';
import { _product } from '@stores/Product';
import Select from '@shared/Select.svelte';
import { _category } from '@stores/Category';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

let units = [];
let taxes = [];
let tax = null;
let unit = null;
let type = null;
let category = null;
let symbology = null;
let tax_method = null;
let categories = [];
let form_errors: {};
export let product: any;
let types = ['Standard', 'Combo', 'Service'];
let tax_methods = ['Inclusive', 'Exclusive'];
let symbologies = ['CODE128', 'CODE39', 'EAN5', 'EAN8', 'EAN13', 'UPC'];

onMount(async () => {
  taxes = await _tax.$all();
  units = await _unit.$all();
  categories = await _category.$all();
  if (product.type) {
    type = product.type;
  }
  if (product.symbology) {
    symbology = product.symbology;
  }
  if (product.category) {
    category = { ...product.category };
    product.category = product.category.id;
  }
  if (product.unit) {
    unit = { ...product.unit };
    product.unit = product.unit.id;
  }
  if (product.taxes) {
    tax = [...product.taxes];
    product.taxes = product.taxes?.map(t => t.id);
  }
  if (product.tax_method) {
    tax_method = product.tax_method;
    // tax_method = { value: product.tax_method, label: product.tax_method };
  }
});

async function generateCode() {
  product.code =
    Math.random().toString().substr(4, 2) +
    Math.random().toString().substr(4, 2) +
    Math.random().toString().substr(4, 2) +
    Math.random().toString().substr(4, 2);
}
async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Product(), product)).then(errors => {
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

  let exists = await _product.$findByCode(product.code, true);
  if (exists) {
    if (!product.id) {
      form_errors = { code: $_('Code is already exists') };
      return form_errors;
    } else {
      let vp = await _product.$get(product.id);
      if (vp.code != product.code) {
        form_errors = { code: $_('Code is already exists') };
        return form_errors;
      }
    }
  }

  if (!Object.keys(form_errors).length) {
    let res = product.id ? await _product.$update(product.id, product) : await _product.$create(product);
    if (res.id) {
      notifications.success($_('Success!'), $_('Product has been saved.'));
      done();
      close();
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<main class="-m-6 flex-1 overflow-y-auto focus:outline-hidden">
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4">
    <h1 class="text-lg leading-6 font-medium sm:truncate">
      {product.id ? 'Edit Product' : 'Add New Product'}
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
          <p class="mt-1 text-sm">
            {$_(product.id ? 'Please fill the form to update product.' : 'Please fill the form to add new product.')}
          </p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="type" class="label"> {$_('Type')} </label>
              <div class="mt-1">
                <Select id="type" suggestions={types} bind:value={product.type} />
              </div>
              <FormError errors={form_errors} key="type" />
            </div>

            <div class="sm:col-span-3">
              <label for="name" class="label"> {$_('Name')} </label>
              <div class="mt-1">
                <input id="name" type="text" name="name" class="input" bind:value={product.name} />
              </div>
              <FormError errors={form_errors} key="name" />
            </div>

            <div class="sm:col-span-3">
              <label for="code" class="label"> {$_('Code')} </label>
              <div class="relative mt-1 rounded-md shadow-xs">
                <input type="text" bind:value={product.code} name="code" id="code" class="input" />
                <button
                  aria-label={$_('Generate')}
                  type="button"
                  on:click={generateCode}
                  class="text-dark-500 dark:text-dark-400 hover:text-dark-700 dark:hover:text-dark-300 hover:bg-dark-200 dark:hover:bg-dark-800 absolute inset-y-0 flex items-center rounded-r-md px-3 ltr:right-0 rtl:left-0"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fill-rule="evenodd"
                      d="M9.243 3.03a1 1 0 01.727 1.213L9.53 6h2.94l.56-2.243a1 1 0 111.94.486L14.53 6H17a1 1 0 110 2h-2.97l-1 4H15a1 1 0 110 2h-2.47l-.56 2.242a1 1 0 11-1.94-.485L10.47 14H7.53l-.56 2.242a1 1 0 11-1.94-.485L5.47 14H3a1 1 0 110-2h2.97l1-4H5a1 1 0 110-2h2.47l.56-2.243a1 1 0 011.213-.727zM9.03 8l-1 4h2.938l1-4H9.031z"
                      clip-rule="evenodd"
                    ></path>
                  </svg>
                </button>
              </div>
              <FormError errors={form_errors} key="code" />
            </div>

            <div class="sm:col-span-3">
              <label for="symbology" class="label"> {$_('Symbology')} </label>
              <div class="mt-1">
                <Select id="symbology" suggestions={symbologies} bind:value={product.symbology} />
              </div>
              <FormError errors={form_errors} key="symbology" />
            </div>

            <div class="sm:col-span-3">
              <label for="cost" class="label"> {$_('Cost')} </label>
              <div class="mt-1">
                <input step="0.01" id="cost" type="number" name="cost" class="input" bind:value={product.cost} />
              </div>
              <FormError errors={form_errors} key="cost" />
            </div>

            <div class="sm:col-span-3">
              <label for="price" class="label"> {$_('Price')} </label>
              <div class="mt-1">
                <input step="0.01" id="price" type="number" name="price" class="input" bind:value={product.price} />
              </div>
              <FormError errors={form_errors} key="price" />
            </div>

            <div class="sm:col-span-3">
              <label for="quantity" class="label"> {$_('Quantity')} </label>
              <div class="mt-1">
                <input step="0.01" id="quantity" type="number" name="quantity" class="input" bind:value={product.quantity} />
              </div>
              <FormError errors={form_errors} key="quantity" />
            </div>

            <div class="sm:col-span-3">
              <label for="alert_quantity" class="label"> {$_('Alert Quantity')} </label>
              <div class="mt-1">
                <input
                  step="0.01"
                  type="number"
                  class="input"
                  id="alert_quantity"
                  name="alert_quantity"
                  bind:value={product.alert_quantity}
                />
              </div>
              <FormError errors={form_errors} key="alert_quantity" />
            </div>

            <div class="sm:col-span-3">
              <label for="category" class="label"> {$_('Category')} </label>
              <div class="mt-1">
                <Select id="category" valueKey="id" labelKey="name" suggestions={categories} bind:value={product.category} />
              </div>
            </div>

            <div class="sm:col-span-3">
              <label for="unit" class="label"> {$_('Unit')} </label>
              <div class="mt-1">
                <Select id="unit" valueKey="id" labelKey="name" suggestions={units} bind:value={product.unit} />
              </div>
            </div>

            <div class="sm:col-span-6">
              <label for="tax" class="label"> {$_('Taxes')} </label>
              <div class="mt-1">
                <Select
                  id="tax"
                  valueKey="id"
                  labelKey="name"
                  multiple={true}
                  clearable={false}
                  searchable={false}
                  suggestions={taxes}
                  bind:value={product.taxes}
                />
              </div>
            </div>

            <div class="sm:col-span-3">
              <label for="tax_method" class="label"> {$_('Tax Method')} </label>
              <div class="mt-1">
                <Select id="tax_method" suggestions={tax_methods} bind:value={product.tax_method} />
              </div>
            </div>

            <div class="sm:col-span-3">
              <label for="alt_name" class="label"> {$_('Alternate Name')} </label>
              <div class="mt-1">
                <input id="alt_name" type="text" name="alt_name" class="input" bind:value={product.alt_name} />
              </div>
              <FormError errors={form_errors} key="alt_name" />
            </div>

            <div class="sm:col-span-6">
              <label for="details" class="label"> {$_('Details')} </label>
              <div class="mt-1">
                <textarea rows="3" bind:value={product.details} name="details" id="details" class="input"></textarea>
              </div>
              <FormError errors={form_errors} key="details" />
            </div>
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
</main>
