<script lang="ts">
import SveltyPicker from 'svelty-picker';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { GiftCard } from '@models/GiftCard';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { _customer } from '@stores/Customer';
import { _gift_card } from '@stores/GiftCard';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

let customers = [];
let form_errors: {};
export let gift_card: any;

onMount(async () => {
  customers = await _customer.$all();
});

async function generateNumber() {
  gift_card.number =
    Math.random().toString().substr(3, 4) +
    Math.random().toString().substr(3, 4) +
    Math.random().toString().substr(3, 4) +
    Math.random().toString().substr(3, 4);
}
async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new GiftCard(), gift_card)).then(errors => {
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
    let res = gift_card.id ? await _gift_card.$update(gift_card.id, gift_card) : await _gift_card.$create(gift_card);
    if (res.id) {
      notifications.success($_('Success!'), $_('Gift card has been saved.'));
      done();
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
      {gift_card.id ? $_('Edit Gift Card') : $_('Add New Gift Card')}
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
          <p class="mt-1 text-sm">{$_('Please fill the form to add new gift card.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="number" class="label"> {$_('Number')} </label>
              <div class="relative mt-1 rounded-md shadow-xs">
                <input type="text" bind:value={gift_card.number} name="number" id="number" class="input" />
                <button
                  aria-label={$_('Generate')}
                  type="button"
                  on:click={generateNumber}
                  class="text-dark-500 dark:text-dark-400 hover:text-dark-700 dark:hover:text-dark-300 hover:bg-dark-200 dark:hover:bg-dark-800 absolute inset-y-0 flex items-center rounded-r-md px-3 ltr:right-0 rtl:left-0"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fill-rule="evenodd"
                      d="M9.243 3.03a1 1 0 01.727 1.213L9.53 6h2.94l.56-2.243a1 1 0 111.94.486L14.53 6H17a1 1 0 110 2h-2.97l-1 4H15a1 1 0 110 2h-2.47l-.56 2.242a1 1 0 11-1.94-.485L10.47 14H7.53l-.56 2.242a1 1 0 11-1.94-.485L5.47 14H3a1 1 0 110-2h2.97l1-4H5a1 1 0 110-2h2.47l.56-2.243a1 1 0 011.213-.727zM9.03 8l-1 4h2.938l1-4H9.031z"
                      clip-rule="evenodd"
                    ></path>
                  </svg>
                </button>
              </div>
              <FormError errors={form_errors} key="number" />
            </div>

            <div class="sm:col-span-3">
              <label for="customer_id" class="label"> {$_('Customer')} </label>
              <select bind:value={gift_card.customer_id} id="customer_id" name="customer_id" class="input">
                <option value=""></option>
                {#each customers as customer}
                  <option value={customer.id}>{customer.name}</option>
                {/each}
              </select>
              <FormError errors={form_errors} key="customer_id" />
            </div>

            <div class="sm:col-span-3">
              <label for="amount" class="label"> {$_('Amount')} </label>
              <div class="mt-1">
                <input step="0.01" id="amount" type="number" name="amount" class="input" bind:value={gift_card.amount} />
              </div>
              <FormError errors={form_errors} key="amount" />
            </div>

            <div class="sm:col-span-3">
              <label for="expiry_date" class="label"> {$_('Expiry Date')} </label>
              <div class="mt-1">
                <!-- <input type="date" class="input" id="expiry_date" name="expiry_date" bind:value="{gift_card.expiry_date}" /> -->
                <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={gift_card.expiry_date} />
              </div>
              <FormError errors={form_errors} key="expiry_date" />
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
</div>
