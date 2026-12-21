<script lang="ts">
import dayjs from 'dayjs';
import { parse } from 'qs';
import { fly } from 'svelte/transition';
import SveltyPicker from 'svelty-picker';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { Payment } from '@models/Payment';
import { createEventDispatcher, onMount } from 'svelte';
import { replace, querystring, location } from '@helpers/router';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import { AppUser } from '@stores/AppUser';
import { _payment } from '@stores/Payment';
import Select from '@shared/Select.svelte';
import { _customer } from '@stores/Customer';
import { _purchase } from '@stores/Purchase';
import { _supplier } from '@stores/Supplier';
import { _gift_card } from '@stores/GiftCard';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import { format_decimal, format_number, generateReference } from '@helpers/helpers';
import Loading from '@app/Shared/Loading.svelte';
import Modal from '@shared/Modal.svelte';
import { Customer } from '@models/Customer';
import CustomerForm from '../Customer/Form.svelte';
import { Supplier } from '@models/Supplier';
import SupplierForm from '../Supplier/Form.svelte';

const dispatch = createEventDispatcher();
const close = () => dispatch('close');
const done = () => dispatch('done');

let customers = [];
let suppliers = [];
let balance = null;
let loading = true;
let customer = null;
let supplier = null;
let gift_card = null;
let form_errors = {};
let old_payment = null;
export let payment: any;
export const params = {};

// $: {
// if ($querystring) {
//   let parsed = parse($querystring);
//   if ($location.includes('payments') && !payment?.amount) {
//     if (parsed.type == 'Customer' && parsed.customer) {
//       customer = customers.find(c => c.id == parsed.customer);
//       payment.type = parsed.type;
//       balance = customer?.balance;
//       payment.customer = parsed.customer;
//       payment.amount = parsed.amount || customer?.balance;
//       payment.amount = format_decimal(payment.amount);
//       payment.sale = parsed.sale || null;
//     } else if (parsed.type == 'Supplier' && parsed.supplier) {
//       supplier = suppliers.find(c => c.id == parsed.supplier);
//       payment.type = parsed.type;
//       balance = supplier?.balance;
//       payment.supplier = parsed.supplier;
//       payment.amount = parsed.amount || supplier?.balance;
//       payment.amount = format_decimal(payment.amount);
//       payment.purchase = parsed.purchase || null;
//     }
//   }
// }
// balance = null;
// if (payment.customer) {
//   let cId = payment.customer?.id || payment.customer;
//   let cus = customers.find(c => c.id == cId);
//   balance = cus?.balance;
// } else if (payment.supplier) {
//   let sId = payment.supplier?.id || payment.supplier;
//   let sup = suppliers.find(c => c.id == sId);
//   balance = sup?.balance;
// }
// }
onMount(async () => {
  old_payment = { ...payment };
  customers = await _customer.$all();
  suppliers = await _supplier.$all();

  if (payment?.id && !$AppUser.admin && !$AppUser.manager) {
    replace('/payments');
  }
  if (!payment.date) {
    payment.date = dayjs().format('YYYY-MM-DD');
  }
  if (!payment.type) {
    payment.type = 'Customer';
  }
  if (payment.customer) {
    customer = customers.find(c => c.id == payment.customer.id);
    payment.customer = customer?.id;
  }
  if (payment.supplier) {
    supplier = suppliers.find(s => s.id == payment.supplier.id);
    payment.supplier = supplier?.id;
  }
  if (!payment.method) {
    payment.method = $_app_settings.payment_methods[0];
  }

  if ($querystring) {
    let parsed = parse($querystring);
    if ($location.includes('payments') && !payment?.amount) {
      if (parsed.type == 'Customer' && parsed.customer) {
        customer = customers.find(c => c.id == parsed.customer);
        payment.type = parsed.type;
        payment.customer = parsed.customer;
        payment.amount = parsed.amount || customer?.balance;
        payment.amount = format_decimal(payment.amount);
        payment.sale = parsed.sale || null;
      } else if (parsed.type == 'Supplier' && parsed.supplier) {
        supplier = suppliers.find(c => c.id == parsed.supplier);
        payment.type = parsed.type;
        payment.supplier = parsed.supplier;
        payment.amount = parsed.amount || supplier?.balance;
        payment.amount = format_decimal(payment.amount);
        payment.purchase = parsed.purchase || null;
      }
    }
  }

  loading = false;
});

// Due/advance amount of the selected customer or supplier; recalculated whenever the type,
// customer or supplier changes (it used to be set only when the form opened).
function partyBalance(type, customerId, supplierId, customerList, supplierList) {
  if (type == 'Customer' && customerId) {
    const id = customerId?.id || customerId;
    return customerList.find(c => c.id == id)?.balance || null;
  }
  if (type == 'Supplier' && supplierId) {
    const id = supplierId?.id || supplierId;
    return supplierList.find(s => s.id == id)?.balance || null;
  }
  return null;
}
$: balance = payment ? partyBalance(payment.type, payment.customer, payment.supplier, customers, suppliers) : null;

let addCustomer = false;
let newCustomer = new Customer();
let selectedCustomer: any = null; // forces the Select to show a customer added from the modal

function openAddCustomer() {
  newCustomer = new Customer();
  addCustomer = true;
}

async function customerAdded(e: CustomEvent<any>) {
  // rel.save() only returns { id, rev }, so load the full record to show it
  const saved = e.detail?.id ? await _customer.$get(e.detail.id) : null;
  if (!saved?.id) return;
  customers = [...customers.filter(c => c.id != saved.id), saved];
  customer = saved;
  selectedCustomer = saved;
  payment.customer = saved.id;
}

// Suppliers can be added inline; the Supplier form itself is limited to admins/managers.
$: canAddSupplier = $AppUser.admin || $AppUser.manager;
let addSupplier = false;
let newSupplier = new Supplier();
let selectedSupplier: any = null; // forces the Select to show a supplier added from the modal

function openAddSupplier() {
  newSupplier = new Supplier();
  addSupplier = true;
}

async function supplierAdded(e: CustomEvent<any>) {
  // rel.save() only returns { id, rev }, so load the full record to show it
  const saved = e.detail?.id ? await _supplier.$get(e.detail.id) : null;
  if (!saved?.id) return;
  suppliers = [...suppliers.filter(s => s.id != saved.id), saved];
  supplier = saved;
  selectedSupplier = saved;
  payment.supplier = saved.id;
}

async function giftcardNumberUpdated() {
  gift_card = null;
  // console.log(payment.card_number);

  let gcard = await _gift_card.$findByNumber(payment.card_number);
  if (gcard) {
    gift_card = await _gift_card.$findByNumber(payment.card_number, true);
    if (gift_card.balance < payment.amount) {
      form_errors = { card_number: 'Card balance is lower than amount' };
    }
  } else {
    form_errors = { card_number: 'No card found with the given number' };
  }
}

async function handleSubmit() {
  if (!payment.user) {
    payment.user = $AppUser.id;
  }
  if (!payment.reference) {
    payment.reference = await generateReference('payments');
  }
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Payment(), payment)).then(errors => {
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

  if (payment.type == 'Customer' && !payment.customer) {
    form_errors.customer = $_('Please select {{x}}', { x: $_('Customer') });
    return form_errors;
  }
  if (payment.type == 'Supplier' && !payment.supplier) {
    form_errors.supplier = $_('Please select {{x}}', { x: $_('Supplier') });
    return form_errors;
  }

  if (payment.method == 'Gift Card') {
    if (gift_card && gift_card.balance < payment.amount) {
      form_errors = { card_number: 'Card balance is lower than amount' };
    } else if (payment.card_number && !gift_card) {
      form_errors = { card_number: 'No card found with the given number' };
    }
  }

  if (!Object.keys(form_errors).length) {
    let res = payment.id ? await _payment.$update(payment.id, payment) : await _payment.$create(payment);
    if (res.id) {
      if (old_payment && old_payment?.id && old_payment.type) {
        // await syncPayment(old_payment, true); // TODO
        if (old_payment.type == 'Customer') {
          if (old_payment.sale) {
            await _sale.$updatePaid(old_payment.sale?.id || old_payment.sale, old_payment.amount, true);
          }
          let customerId = old_payment.customer?.id || old_payment.customer;
          await _customer.$updateBalance(customerId, old_payment.amount, false, 'payment', old_payment.id, 'Editing Payment');
        } else if (old_payment.type == 'Supplier') {
          if (old_payment.purchase) {
            await _purchase.$updatePaid(old_payment.purchase?.id || old_payment.purchase, old_payment.amount, true);
          }
          let supplierId = old_payment.supplier?.id || old_payment.supplier;
          await _supplier.$updateBalance(supplierId, old_payment.amount, false, 'payment', old_payment.id, 'Editing Payment');
        }
      }
      // await syncPayment(payment); // TODO
      if (payment.type == 'Customer') {
        if (payment.sale) {
          await _sale.$updatePaid(payment.sale?.id || payment.sale, payment.amount);
        }
        let customerId = payment.customer?.id || payment.customer;
        await _customer.$updateBalance(customerId, payment.amount, true, 'payment', res.id, 'Payment Saved');
      } else if (payment.type == 'Supplier') {
        if (payment.purchase) {
          await _purchase.$updatePaid(payment.purchase?.id || payment.purchase, payment.amount);
        }
        let supplierId = payment.supplier?.id || payment.supplier;
        await _supplier.$updateBalance(supplierId, payment.amount, true, 'payment', res.id, 'Payment Saved');
      }
      if (payment.method == 'Gift Card' && gift_card) {
        gift_card.balance = Number(gift_card.balance) - Number(payment.amount);
        await _gift_card.$update(gift_card.id, gift_card);
      }
      notifications.success($_('Success!'), $_('Payment has been saved.'));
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
      {payment.id ? 'Edit Payment' : 'Add New Payment'}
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
    {#if loading}
      <Loading />
    {:else}
      <form on:submit|preventDefault={handleSubmit} autocomplete="off" class="divide-dark-200 dark:divide-dark-700 divide-y">
        <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
          <div>
            <p class="mt-1 text-sm">{$_('Please fill the form to add new payment.')}</p>

            <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
              <div class="sm:col-span-2">
                <label for="type" class="label"> {$_('Type')} </label>
                <div class="mt-1">
                  <Select id="type" clearable={false} bind:value={payment.type} suggestions={['Customer', 'Supplier']} />
                </div>
                <FormError errors={form_errors} key="type" />
              </div>

              {#if payment.type == 'Customer'}
                <div class="sm:col-span-4">
                  <label for="customer" class="label"> {$_('Customer')} </label>
                  <div class="mt-1 flex">
                    <div class="relative flex grow items-stretch focus-within:z-10">
                      <Select
                        id="customer"
                        valueKey="id"
                        labelKey="name"
                        extraClass="input-group"
                        suggestions={customers}
                        bind:value={payment.customer}
                        updateCurrent={selectedCustomer}
                      />
                    </div>
                    <button
                      type="button"
                      title={$_('Add Customer')}
                      on:click={openAddCustomer}
                      class="border-dark-200 dark:border-dark-700 dark:bg-dark-700 text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 focus:ring-primary-300 relative -ml-px inline-flex items-center justify-center border bg-white px-2.5 focus:z-10 focus:ring-2 focus:ring-offset-0 focus:outline-hidden ltr:rounded-r-md rtl:rounded-l-md"
                    >
                      <span class="sr-only">{$_('Add Customer')}</span>
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path
                          fill-rule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                          clip-rule="evenodd"
                        ></path>
                      </svg>
                    </button>
                  </div>
                  <FormError errors={form_errors} key="customer" />
                </div>
              {:else if payment.type == 'Supplier'}
                <div class="sm:col-span-4">
                  <label for="supplier" class="label"> {$_('Supplier')} </label>
                  <div class="mt-1 flex">
                    <div class="relative flex grow items-stretch focus-within:z-10">
                      <Select
                        id="supplier"
                        valueKey="id"
                        labelKey="name"
                        extraClass={canAddSupplier ? 'input-group' : ''}
                        suggestions={suppliers}
                        bind:value={payment.supplier}
                        updateCurrent={selectedSupplier}
                      />
                    </div>
                    {#if canAddSupplier}
                      <button
                        type="button"
                        title={$_('Add Supplier')}
                        on:click={openAddSupplier}
                        class="border-dark-200 dark:border-dark-700 dark:bg-dark-700 text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 focus:ring-primary-300 relative -ml-px inline-flex items-center justify-center border bg-white px-2.5 focus:z-10 focus:ring-2 focus:ring-offset-0 focus:outline-hidden ltr:rounded-r-md rtl:rounded-l-md"
                      >
                        <span class="sr-only">{$_('Add Supplier')}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path
                            fill-rule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                            clip-rule="evenodd"
                          ></path>
                        </svg>
                      </button>
                    {/if}
                  </div>
                  <FormError errors={form_errors} key="supplier" />
                </div>
              {/if}

              <div class="sm:col-span-3">
                <label for="date" class="label"> {$_('Date')} </label>
                <div class="mt-1">
                  <!-- <input type="date" bind:value="{payment.date}" name="date" id="date" class="input" /> -->
                  <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={payment.date} />
                </div>
                <FormError errors={form_errors} key="date" />
              </div>

              <div class="sm:col-span-3">
                <label for="reference" class="label"> {$_('Reference')} </label>
                <div class="mt-1">
                  <input type="text" bind:value={payment.reference} name="reference" id="reference" class="input" />
                </div>
                <FormError errors={form_errors} key="reference" />
              </div>

              <div class="sm:col-span-3">
                <label for="amount" class="label"> {$_('Amount')} </label>
                <div class="mt-1">
                  <input type="number" step="0.01" bind:value={payment.amount} name="amount" id="amount" class="input" />
                </div>
                {#if balance}
                  {#if balance > 0}
                    <div transition:fly|global={{ duration: 100, y: -25 }} class="text-sm text-yellow-500">
                      {$_('Due Amount: {{x}}', { x: format_number(balance) })}
                      {#if old_payment && payment.id}
                        + {format_number(old_payment.amount)}
                      {/if}
                    </div>
                  {:else}
                    <div transition:fly|global={{ duration: 100, y: -25 }} class="text-sm text-green-500">
                      {$_('Advance Amount: {{x}}', { x: format_number(balance) })}
                      {#if old_payment && payment.id}
                        - {format_number(old_payment.amount)}
                      {/if}
                    </div>
                  {/if}
                {/if}
                <FormError errors={form_errors} key="amount" />
              </div>

              <div class="sm:col-span-3">
                <label for="method" class="label"> {$_('Payment method')} </label>
                <div class="mt-1">
                  <!-- <select bind:value="{payment.method}" id="method" name="method" class="input">
                  {#each $_app_settings.payment_methods as payment_method}
                    <option value="{payment_method}">{payment_method}</option>
                  {/each}
                </select> -->
                  <Select id="method" bind:value={payment.method} suggestions={[...$_app_settings.payment_methods, 'Gift Card']} />
                </div>
                <FormError errors={form_errors} key="method" />
              </div>

              {#if payment.method == 'Gift Card'}
                <div class="sm:col-span-6">
                  <label for="card_number" class="label"> {$_('Gift Card Number')} </label>
                  <div class="mt-1">
                    <input
                      type="text"
                      class="input"
                      id="card_number"
                      name="card_number"
                      inputmode="numeric"
                      pattern="[-+]?[0-9]*[.,]?[0-9]+"
                      bind:value={payment.card_number}
                      on:change={() => giftcardNumberUpdated()}
                    />
                  </div>
                  {#if gift_card}
                    <span class="text-sm">{$_('Balance')}: {format_number(gift_card.balance)}</span>
                  {/if}
                  <FormError errors={form_errors} key="card_number" />
                </div>
              {/if}

              <div class="sm:col-span-6">
                <label for="note" class="label"> {$_('Note')} </label>
                <div class="mt-1">
                  <textarea rows="3" bind:value={payment.note} name="note" id="note" class="input"></textarea>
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
    {/if}
  </div>
</div>

{#if addCustomer}
  <Modal on:close={() => (addCustomer = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <CustomerForm customer={newCustomer} on:done={customerAdded} on:close={() => (addCustomer = false)} />
  </Modal>
{/if}

{#if addSupplier}
  <Modal on:close={() => (addSupplier = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <SupplierForm supplier={newSupplier} on:done={supplierAdded} on:close={() => (addSupplier = false)} />
  </Modal>
{/if}
