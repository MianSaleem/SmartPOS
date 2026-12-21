<script lang="ts">
import dayjs from 'dayjs';
import SveltyPicker from 'svelty-picker';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Expense } from '@models/Expense';
import { replace } from 'svelte-spa-router';
import { createEventDispatcher, onMount } from 'svelte';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import { AppUser } from '@stores/AppUser';
import { _expense } from '@stores/Expense';
import Select from '@shared/Select.svelte';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { calculate_tax, format_decimal, format_currency, generateReference } from '@helpers/helpers';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

let tax = [];
let taxes = [];
let form_errors: {};
export const params = {};
export let expense: any;

$: {
  expense.tax_amount = 0;
  expense.total = format_decimal(Number(expense.amount));
  expense.net_amount = format_decimal(Number(expense.amount));
  if (expense.amount && expense.taxes && expense.taxes.length) {
    expense.taxes.map(tId => {
      let etax = taxes.find(t => t.id == tId);
      if (etax) {
        expense.tax_amount += format_decimal(calculate_tax(expense.amount, etax.rate, expense.tax_method));
      }
    });
    if (expense.tax_method == 'Inclusive') {
      expense.total = format_decimal(Number(expense.amount));
      expense.net_amount = format_decimal(Number(expense.amount) - expense.tax_amount);
    } else {
      expense.net_amount = format_decimal(Number(expense.amount));
      expense.total = Number(expense.amount) + expense.tax_amount;
    }
  }
}

onMount(async () => {
  taxes = await _tax.$all();
  if (expense && !$AppUser.admin && !$AppUser.manager) {
    replace('/expenses');
  }
  if (expense.taxes && expense.taxes.length) {
    tax = taxes.filter(t => expense.taxes.includes(t.id));
  }
  if (!expense.date) {
    expense.date = dayjs().format('YYYY-MM-DD');
  }
});

async function handleSubmit() {
  if (!expense.user) {
    expense.user = $AppUser.id;
  }
  if (!expense.reference) {
    expense.reference = await generateReference('expenses');
  }
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Expense(), expense)).then(errors => {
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
    let res = expense.id ? await _expense.$update(expense.id, expense) : await _expense.$create(expense);
    if (res.id) {
      notifications.success($_('Success!'), $_('Expense has been saved.'));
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
      {expense.id ? 'Edit Expense' : 'Add New Expense'}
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
          <p class="mt-1 text-sm">{$_('Please fill the form to add new expense.')}</p>

          <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
            <div class="sm:col-span-3">
              <label for="date" class="label"> {$_('Date')} </label>
              <div class="mt-1">
                <!-- <input type="date" bind:value="{expense.date}" name="date" id="date" class="input" /> -->
                <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={expense.date} />
              </div>
              <FormError errors={form_errors} key="date" />
            </div>

            <div class="sm:col-span-3">
              <label for="reference" class="label"> {$_('Reference')} </label>
              <div class="mt-1">
                <input type="text" bind:value={expense.reference} name="reference" id="reference" class="input" />
              </div>
              <FormError errors={form_errors} key="reference" />
            </div>

            <div class="sm:col-span-6">
              <label for="amount" class="label"> {$_('Amount')} </label>
              <div class="mt-1">
                <input type="number" step="0.01" bind:value={expense.amount} name="amount" id="amount" class="input" />
              </div>
              <FormError errors={form_errors} key="amount" />
            </div>

            <!-- <div class="sm:col-span-3">
              <label for="attachment" class="label"> {$_('Attachment')} </label>
              <div class="mt-1">
                <input type="number" step="0.01" bind:value="{expense.attachment}" name="attachment" id="attachment" class="input" />
              </div>
              <FormError errors="{form_errors}" key="attachment" />
            </div> -->

            <div class="sm:col-span-3">
              <label for="company" class="label"> {$_('Company')} </label>
              <div class="mt-1">
                <input type="text" bind:value={expense.company} name="company" id="company" class="input" />
              </div>
              <FormError errors={form_errors} key="company" />
            </div>

            <div class="sm:col-span-3">
              <label for="tax_number" class="label"> {$_('Tax Number')} </label>
              <div class="mt-1">
                <input type="text" bind:value={expense.tax_number} name="tax_number" id="tax_number" class="input" />
              </div>
              <FormError errors={form_errors} key="tax_number" />
            </div>

            {#if expense.tax_number}
              <div class="sm:col-span-4">
                <label for="tax" class="label"> {$_('Taxes')} </label>
                <div class="mt-1">
                  <Select
                    id="tax"
                    valueKey="id"
                    placeholder=""
                    labelKey="name"
                    multiple={true}
                    clearable={false}
                    searchable={false}
                    suggestions={taxes}
                    bind:value={expense.taxes}
                  />
                </div>
              </div>

              <div class="sm:col-span-2">
                <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                <div class="mt-1">
                  <Select placeholder="" id="tax_method" bind:value={expense.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                </div>
                <FormError errors={form_errors} key="tax_method" />
              </div>

              <div class="font-mono text-sm sm:col-span-6">
                {$_('Net Amount')}: {expense.net_amount ? format_currency(expense.net_amount) : 0},
                {$_('Tax Amount')}: {expense.tax_amount ? format_currency(expense.tax_amount) : 0},
                <strong>{$_('Total')}: {expense.total ? format_currency(expense.total) : 0}</strong>
              </div>
            {/if}

            <div class="sm:col-span-6">
              <label for="note" class="label"> {$_('Note')} </label>
              <div class="mt-1">
                <textarea rows="3" bind:value={expense.note} name="note" id="note" class="input"></textarea>
              </div>
              <FormError errors={form_errors} key="note" />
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
