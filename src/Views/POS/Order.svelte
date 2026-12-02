<script lang="ts">
// Tauri
import { emit } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { info, error } from '@tauri-apps/plugin-log';

import dayjs from 'dayjs';
import { ulid } from 'ulid';
import throttle from 'lodash/throttle';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { push, link } from 'svelte-spa-router';
import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import { Sale } from '@models/Sale';
import { _sale } from '@stores/Sale';
import { _unit } from '@stores/Unit';
import { _order } from '@stores/Order';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { Payment } from '@models/Payment';
import { _payment } from '@stores/Payment';
import { _product } from '@stores/Product';
import Select from '@shared/Select.svelte';
import { Customer } from '@models/Customer';
import { SaleItem } from '@models/SaleItem';
import Confirm from '@shared/Confirm.svelte';
import { _customer } from '@stores/Customer';
import Loading from '@shared/Loading.svelte';
import Tooltip from '@shared/Tooltip.svelte';
import { _gift_card } from '@stores/GiftCard';
import Dropdown from '@shared/Dropdown.svelte';
import { _app_settings } from '@stores/AppData';
import FormError from '@shared/FormError.svelte';
import { _open_register } from '@stores/Register';
import CustomerForm from '../Customer/Form.svelte';
import InputNumber from '@shared/InputNumber.svelte';
import { notifications } from '@stores/Notifications';
import { _state, _last_sale } from '@stores/AppState';
import { format_number, updateProductsTrail } from '@helpers/helpers';
import { calculateOrder, onlyDiscount, syncProductQuantity } from '@helpers/Order';
import { _order_data, _order_event, _order_customer_event } from '@stores/OrderData';

let itemDiv;
let tax = null;
let taxes = [];
let units = [];
let orders = [];
let unit = null;
let itaxes = [];
let item = null;
let show = false;
let customers = [];
let loading = true;
let customer = null;
let gift_card = null;
let form_errors: {};
let selected = null;
let showModal = false;
let addCustomer = false;
let paymentModal = false;
let showCustomer = false;
let order_customer = null;
let payment = new Payment();
export let sale = new Sale();
let newCustomer = new Customer();
let noteOptions = [10, 20, 50, 100];
let noteCounts = Array(noteOptions.length).fill(0);

// function close() {
//   show = false;
// }

const dispatch = createEventDispatcher();
const deleted = id => dispatch('deleted', id);
const print = type => dispatch('print', type);

// const unsubscribe = _order_data.subscribe(data => {
//   orderData = { ...data };
// });
// onDestroy(unsubscribe);

$: {
  if (sale) {
    if (sale.items && sale.items.length) {
      gotoLastItem();
      sale = calculateOrder(sale, taxes, customers, 'customer');
      customer = customers.find(c => c.id == sale.customer);
      saveOrder();
      // lodash.throttle(saveOrder, 200);
    }
  }
}

// The order's customer, also sent to the customer view. Derived from the sale so it is set for the
// default customer, resumed orders and newly added customers, not only after picking one by hand.
$: order_customer = (sale && customers.find(c => c.id == (sale.customer?.id || sale.customer))) || null;

const productEvent = _order_event.subscribe(event => {
  if (event) {
    handleProductSelect(event);
  }
});
const customerEvent = _order_customer_event.subscribe(event => {
  if (event) {
    customerAdded(event);
  }
});
onDestroy(() => {
  saveOrder();
  productEvent();
  customerEvent();
});

onMount(async () => {
  taxes = await _tax.$all();
  customers = await _customer.$all();
  // orders = await _order.$all($AppUser.id);
  // if (orders && orders.length) {
  //   let order = orders[0];
  //   customer = customers.find(c => c.id == order.customer);
  //   sale = { ...order, id: null, rev: null, order_id: order.id };
  //   _order_data.update(data => ({ ...data, oId: sale.order_id }));
  // }
  customer = customers.find(c => c.id == sale.customer);
  // order_customer = { ...customer };

  loading = false;
});

function updateCash(opt, i) {
  noteCounts[i] += 1;
  payment.paying = noteCounts.map((n, idx) => (n ? Number(n) * Number(noteOptions[idx]) : 0)).reduce((a, b) => a + b, 0);

  // payment.amount == sale.grand_total + sale.rounding ? (payment.amount = Number(opt)) : (payment.amount += Number(opt));
}

function clearNotes() {
  payment.paying = 0; //sale.grand_total + sale.rounding;
  noteCounts = noteCounts.map(() => 0);
}

const saveOrder = throttle(async () => {
  // console.log('called', new Date().getTime());
  if (sale.order_id) {
    let order = await _order.$get(sale.order_id);
    let o = { ...sale, id: order.id, rev: order.rev };
    order = await _order.$save(o);

    // emit('order_updated', { order: o, customer, user: $AppUser });
    // console.log(`Order ${order.id} updated.`);
    await invoke('order_updated', { data: JSON.stringify({ order: o, customer: order_customer, user: $AppUser }) }).catch(err =>
      error(err)
    );
  }
}, 250);

async function gotoLastItem() {
  await tick();
  if (itemDiv) {
    itemDiv.scrollTop = itemDiv.scrollHeight + 500;
  }
}

async function printNow(type) {
  print({ type });
}

async function deleteOrder(notify = true) {
  deleted({ id: sale.order_id, notify });
}

// async function holdOrder() {
//   console.log('Hold order');
// }

async function customerAdded(event) {
  customer = await _customer.$get(event.detail);
  customers = [...customers.filter(c => c.id != customer.id), customer];
  sale.customer = customer.id;
  addCustomer = false;
}

function showCustomerDetails(event) {
  if (order_customer) {
    showCustomer = true;
  }
}

function handleProductSelect(event: any) {
  item = null;
  form_errors = {};
  let detail = event.detail;
  let i = sale.items.find(si => si.id == detail.id);
  if (i) {
    i.quantity = Number(i.quantity) + 1;
    sale.items = sale.items.map(si => (si.id == i.id ? i : si));
  } else {
    detail.all_taxes = detail.taxes && detail.taxes.length ? [...detail.taxes] : [];
    detail.taxes = detail.all_taxes.filter(t => {
      if (t.state) {
        let customer = customers.find(c => c.id == sale.customer);
        let same = customer && customer.state == $_app_settings.state;
        return t.same ? same : !same;
      }
      return true;
    });
    sale.items = [
      ...sale.items,
      {
        ...detail,
        quantity: 1,
        available: detail.quantity,
        taxes: detail.taxes && detail.taxes.length ? detail.taxes.map(t => t.id) : [],
      },
    ];
  }
  setTimeout(() => {
    item = null;
    document.getElementById('product-search').value = '';
    document.getElementById('product-search').focus();
  }, 10);
}

function showPaymentModal() {
  if (sale.items && sale.items.length) {
    paymentModal = true;
    payment.amount = sale.grand_total + sale.rounding;
    if (!payment.method) {
      payment.method = $_app_settings.payment_methods[0];
    }
    if (gift_card && gift_card.balance < payment.amount) {
      form_errors = { card_number: 'Card balance is lower than amount' };
    } else if (payment.card_number && !gift_card) {
      form_errors = { card_number: 'No card found with the given number' };
    } else {
      form_errors = null;
    }
  } else {
    notifications.error($_('Order is empty!'), $_('Please add at least one item.'));
  }
}

async function showItemModal(i: Object) {
  showModal = true;
  selected = { ...i };
  itaxes = taxes.filter(t => selected.taxes.includes(t.id));
  if (selected.unit) {
    unit = { ...selected.unit };
    units = unit && unit.subunits.length ? unit.subunits : [];
    delete unit.subunits;
    if (!units.find(u => u.code == unit.code)) {
      units.push(unit);
    }
    if (selected.unit_name) {
      unit = units.find(u => u.name == selected.unit_name);
    }
  } else {
    units = [];
    unit = null;
  }
}

async function hideItemModal() {
  showModal = false;
  selected = null;
}

async function giftcardNumberUpdated() {
  gift_card = null;
  console.log(payment.card_number);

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

function updateItem() {
  if (selected.quantity) {
    selected.all_taxes = taxes.filter(t => selected.taxes.includes(t.id));
    sale.items = sale.items.map(si => (si.id == selected.id ? selected : si));
  } else {
    sale.items = sale.items.filter(si => si.id != selected.id);
  }
  hideItemModal();
}

async function handleSubmit() {
  // console.log(sale, payment);
  if (!sale.user) {
    sale.user = $AppUser.id;
  }

  if ($_open_register) {
    sale.register_id = $_open_register.id;
  }

  form_errors = await validate(sale).then(errors => {
    form_errors = {};
    if (errors.length > 0) {
      errors.map(vr =>
        vr.property
          ? (form_errors[vr.property] = Object.values(vr.constraints)
              .reverse()
              .map(e => e.charAt(0).toUpperCase() + e.slice(1))
              .join('<br>'))
          : null
      );
    }
    return form_errors;
  });

  if (payment.amount < sale.grand_total + sale.rounding && sale.customer == $_app_settings.default_customer) {
    notifications.error($_('Error!'), $_('You should not add sale without payment for default customer.'));
    return false;
  }

  if (payment.method == 'Gift Card') {
    if (gift_card && gift_card.balance < payment.amount) {
      form_errors = { card_number: 'Card balance is lower than amount' };
    } else if (payment.card_number && !gift_card) {
      form_errors = { card_number: 'No card found with the given number' };
    }
  }

  if (!sale.reference) {
    sale.reference = ulid();
  }

  let exists = await _sale.$findByReference(sale.reference, true);
  if (exists) {
    sale.reference = ulid();
    // if (!sale.id) {
    // notifications.error($_('Error!'), $_('Reference is already used'));
    // return false;
    // } else {
    //   let vp = await _sale.$get(sale.id);
    //   if (vp.reference != sale.reference) {
    //     notifications.error($_('Error!'), $_('Reference is already used'));
    //     return false;
    //   }
    // }
  }

  if (Object.keys(form_errors).length) {
    let error_message = '';
    Object.keys(form_errors).map((key, i) => {
      error_message += (i ? '<br>' : '') + form_errors[key] + ' ';
    });
    notifications.error($_('Failed!'), error_message);
    return form_errors;
  }

  if (!$_app_settings.overselling) {
    let out_of_stock = sale.items.filter(i => i.out_of_stock);
    if (out_of_stock.length) {
      notifications.error($_('Error!'), $_('{{x}} item(s) are out of stock.', { x: out_of_stock.length }));
      return false;
    }
  }

  let cId = sale.customer?.id || sale.customer;
  if (!cId) {
    form_errors.customer = $_('Customer should not be empty');
    return false;
  }

  let customerD = await _customer.$get(cId);
  if (
    customerD &&
    customerD.due_limit &&
    Number(customerD.balance) + Number(sale.grand_total) > Number(customerD.due_limit) + Number(payment.amount)
  ) {
    notifications.error($_('Error!'), $_('Customer due limit of {{x}} is reached', { x: format_number(customerD.due_limit) }));
    return false;
  }

  let badPrices = {};
  sale.items = sale.items.map(i => {
    if (i.min_price && i.price < i.min_price) {
      badPrices[i.code] = true;
    } else if (i.price <= 0) {
      badPrices[i.code] = true;
    }
    let productId = i.id ? i.id : i.product;
    let saleItem = new SaleItem();
    saleItem.type = i.type;
    saleItem.cost = i.cost;
    saleItem.product = productId;
    saleItem.code = i.code;
    saleItem.name = i.name;
    saleItem.price = i.price;
    saleItem.min_price = i.min_price;
    saleItem.taxes = i.taxes;
    saleItem.all_taxes = i.all_taxes;
    saleItem.total = i.total;
    saleItem.comment = i.comment;
    saleItem.quantity = i.quantity;
    saleItem.discount = i.discount;
    saleItem.discount = i.discount;
    saleItem.tax_amount = i.tax_amount;
    saleItem.tax_method = i.tax_method;
    saleItem.discount_amount = i.discount_amount;
    saleItem.unit_name = i.unit_name || null;
    saleItem.unit = i.unit;
    if (i.type == 'Combo') {
      saleItem.items = i.items;
    }
    return saleItem;
  });

  let badItems = Object.keys(badPrices);
  if (badItems.length) {
    notifications.error($_('Error!'), $_('{{x}} item(s) price is lower than allowed.', { x: badItems.length }));
    badItems.map(x => {
      notifications.error(x, $_('Item price is lower than allowed.', { x }));
    });
    // paymentModal = false; // close payment modal
    return false;
  }

  for await (const slItem of sale.items) {
    if (slItem.items && slItem.items.length) {
      let si = [];
      for await (const slii of slItem.items) {
        let item = await _product.$get(slii.id);
        si.push({ ...slii, code: item.code, name: item.name });
      }
      slItem.items = si;
    }
  }

  if (!Object.keys(form_errors).length) {
    delete sale.id;
    delete sale.rev;
    delete sale.table;
    sale.date = dayjs().format('YYYY-MM-DD');
    let res = await _sale.$create(sale);

    if (res.id) {
      let sc = null;
      if (sale.status == 'Completed') {
        await syncProductQuantity(sale);
        let customerId = sale.customer?.id || sale.customer;
        sc = await _customer.$updateBalance(customerId, sale.grand_total + sale.rounding, false, 'sale', res.id, 'Sale Saved');
        await updateProductsTrail(sale.items, 'withdraw', 'sale', res.id, 'Sale Saved');
      }
      if (payment.amount > 0) {
        let gtotal = sale.grand_total + sale.rounding;
        if (payment.amount > gtotal) {
          payment.amount = gtotal;
        }
        payment.sale = res.id;
        payment.date = sale.date;
        payment.user = sale.user;
        payment.type = 'Customer';
        payment.reference = ulid();
        payment.customer = sale.customer?.id || sale.customer;
        if ($_open_register) {
          payment.register_id = $_open_register.id;
        }
        let pres = await _payment.$create(payment);
        if (pres.id) {
          sc = await _customer.$updateBalance(payment.customer, payment.amount, true, 'payment', pres.id, 'Payment Saved');
          await _sale.$updatePaid(res.id, payment.amount);
        }
        if (payment.method == 'Gift Card' && gift_card) {
          gift_card.balance = Number(gift_card.balance) - Number(payment.amount);
          await _gift_card.$update(gift_card.id, gift_card);
        }
      }
      _last_sale.set(res.id);
      deleteOrder(false);
      paymentModal = false;
      notifications.success($_('Success!'), $_('Sale has been saved.'));
      sale.customer = '';
      // push('/sales');
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}

// let keys = '';
// function handleKeydown(event) {
//   if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
//     if (event.keyCode == 13) {
//       keys = '';
//     } else if (event.key.length == 1) {
//       keys = keys + event.key;
//     }
//   }
// }
</script>

<!-- <svelte:window on:keydown="{handleKeydown}" /> -->
<div class="w-full h-page">
  <!-- {#if loading}
    <Loading height="h-96" /> -->
  {#if !loading && sale}
    <form on:submit|preventDefault={handleSubmit} autocomplete="off">
      <div class="relative z-20 bg-dark-100 dark:bg-dark-900">
        <div class="p-2 flex rounded-md">
          <div class="relative z-20 flex items-stretch grow focus-within:z-10">
            <div class="absolute inset-y-0 ltr:left-0 rtl:right-0 ltr:pl-2 rtl:pr-2 flex items-center pointer-events-none">
              <svg class="h-5 w-5 text-dark-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path
                  d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z"
                ></path>
              </svg>
            </div>
            <Select
              id="customer"
              valueKey="id"
              labelKey="name"
              extraClass="input-group"
              suggestions={customers}
              bind:value={sale.customer}
              updateCurrent={sale.customer}
              placeholder={$_('Select Customer')}
            />
          </div>
          <button aria-label="{$_('Customer Details')}"
            type="button"
            on:click={showCustomerDetails}
            class="-ml-px relative inline-flex justify-center p-2 border dark:border-dark-700 text-sm text-white dark:bg-dark-900 hover:bg-dark-200 dark:hover:bg-dark-800 focus:outline-hidden focus:z-30 focus:ring-2 focus:ring-offset-0 focus:ring-primary-300 dark:disabled:bg-dark-900/50 disabled:text-white/50"
          >
            <svg
              class="h-5 w-5 text-dark-500 dark:text-dark-400"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"></path>
              <path
                fill-rule="evenodd"
                d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                clip-rule="evenodd"
              ></path>
            </svg>
          </button>
          <button aria-label="{$_('Add Customer')}"
            type="button"
            on:click={() => (addCustomer = true)}
            class="-ml-px relative inline-flex justify-center p-2 border dark:border-dark-700 text-sm text-white dark:bg-dark-900 hover:bg-dark-200 dark:hover:bg-dark-800 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-300 dark:disabled:bg-dark-900/50 disabled:text-white/50 ltr:rounded-r-md rtl:rounded-l-md"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5 text-dark-500 dark:text-dark-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fill-rule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                clip-rule="evenodd"
              ></path>
            </svg>
          </button>
        </div>
      </div>
      <div bind:this={itemDiv} class="pos-items overflow-y-auto bg-white dark:bg-dark-800">
        <!-- {#if sale.items && sale.items.length} -->
        <!-- <table class="min-w-full divide-y divide-dark-200">
              <thead class="bg-dark-50 sticky top-0">
                <tr>
                  <th scope="col" class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">Name</th>
                  <th scope="col" class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">Title</th>
                  <th scope="col" class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">Email</th>
                  <th scope="col" class="px-6 py-3 ltr:text-left rtl:text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">Role</th>
                  <th scope="col" class="relative px-6 py-3">
                    <span class="sr-only">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody> -->
        <div class="relative w-full border-t border-b dark:border-dark-700">
          <div
            class="sticky z-10 top-0 p-2 border-t border-b dark:border-dark-700 bg-dark-100 dark:bg-dark-700 w-full flex items-stretch gap-x-2"
          >
            <div class="w-full flex items-center">{$_('Description')}</div>
            <div class="flex-none w-16 flex items-center justify-center">
              {$_('Price')}
            </div>
            <div class="flex-none w-20 flex items-center justify-center">
              {$_('Qty')}
            </div>
            <div class="flex-none w-16 flex items-center justify-center">{$_('Subtotal')}</div>
          </div>

          <div class="w-full divide-y divide-dark-200 dark:divide-dark-700">
            {#if sale.items && sale.items.length}
              {#each sale.items as item, i}
                <div transition:fly|global={{ duration: 200, y: -25 }} class="p-2 w-full flex items-stretch gap-x-2">
                  <div class="w-full flex justify-start items-center ltr:pl-px rtl:pr-px">
                    <button
                      type="button"
                      on:click={() => showItemModal(item)}
                      class="transition-all text-sm justify-start text-start font-bold hover:-m-1 rounded-md hover:p-1 hover:bg-dark-100 dark:hover:bg-dark-900 focus:outline-hidden focus:border-transparent focus:ring-0"
                    >
                      {item.code}
                      <div class="text-xs font-light">{item.name}</div>
                    </button>
                  </div>
                  <div class="flex-none w-16 h-8 flex items-center justify-end ltr:text-right rtl:text-left">
                    {format_number(item.unit_price)}
                    <!-- <input type="number" class="input" bind:value="{item.price}" /> -->
                  </div>
                  <div class="flex-none w-20 h-8 border dark:border-dark-700 rounded-md">
                    <InputNumber padding="py-1" bind:value={item.quantity} width="w-20" />
                  </div>
                  <div class="flex-none w-16 h-8 flex items-center justify-end ltr:text-right rtl:text-left">
                    {format_number(item.total)}
                  </div>
                </div>
              {/each}
            {:else}
              <h1
                class="w-full bg-white dark:bg-dark-800 text-center px-4 py-8 -mb-px text-lg font-extralight text-dark-500 dark:text-dark-400"
              >
                {$_('Order is empty!')}<br />
                {$_('Please add at least one item.')}
              </h1>
            {/if}
          </div>
        </div>
        <!-- </tbody>
            </table> -->
        <!-- {:else}
          <h1 class="w-full text-center p-4 text-lg font-extralight text-dark-500 dark:text-dark-400">{$_('No Item added yet')}</h1>
        {/if} -->
      </div>
      <div class="w-full flex flex-col">
        <div class="relative w-full px-2 py-2 flex items-center justify-between bg-dark-100 dark:bg-dark-900 border-t dark:border-dark-700">
          <span class="flex items-center">
            <span>{$_('Total')}</span>
            <Dropdown>
              <button aria-label="{$_('Details')}" slot="button" type="button" class="ltr:ml-1 rtl:mr-1 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </button>

              <div class="w-56 bg-dark-100 dark:bg-dark-700 rounded-md">
                <dl class="divide-y dark:divide-dark-600">
                  <div class="px-4 py-2 flex items-center justify-between gap-2">
                    <div>{$_('Discount')}</div>
                    <div class="font-semibold">
                      <!-- {#if sale.order_discount_amount && sale.product_discount_amount != sale.total_discount_amount}
                        <div>{format_number(sale.product_discount_amount)}</div>
                        <div class=" border-b dark:border-dark-700">
                          + {format_number(sale.order_discount_amount)}
                        </div>
                      {/if} -->
                      <div class="font-bold">{format_number(sale.total_discount_amount)}</div>
                    </div>
                  </div>

                  <div class="px-4 py-2 flex items-center justify-between gap-2">
                    <div>{$_('Tax')}</div>
                    <div class="font-semibold">
                      <!-- {#if sale.order_tax_amount && sale.product_tax_amount != sale.total_tax_amount}
                        <div>{format_number(sale.product_tax_amount)}</div>
                        <div class=" border-b dark:border-dark-700">
                          + {format_number(sale.order_tax_amount)}
                        </div>
                      {/if} -->
                      <div class="font-bold">{format_number(sale.total_tax_amount)}</div>
                    </div>
                  </div>

                  <div class="px-4 py-2 flex items-center justify-between gap-2">
                    <div>{$_('Total')}</div>
                    <div class="font-semibold">
                      {#if format_number(sale.total) != format_number(sale.grand_total)}
                        <del class="text-error-500">{format_number(sale.total)}</del>
                      {/if}
                      <div class="font-bold">{format_number(sale.grand_total)}</div>
                    </div>
                  </div>
                </dl>
              </div>
            </Dropdown>
          </span>
          <span class="ltr:text-right rtl:text-left">{format_number(sale.grand_total)}</span>
        </div>
        <div class="w-full flex items-stretch justify-stretch">
          {#if $_last_sale}
            <Tooltip title={$_('Receipt')} parentWidth="w-14" tipClasses="w-20">
              <button aria-label="{$_('Receipt')}"
                type="button"
                on:click={() => printNow('Receipt')}
                class="w-full flex justify-center p-3 border border-transparent text-sm text-white bg-teal-600 hover:bg-teal-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-teal-600/50 disabled:text-white/50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
              </button>
            </Tooltip>
          {/if}
          <Tooltip title={$_('Delete')} parentWidth="w-16" tipClasses="w-16">
            <Confirm confirmText="Yes, delete" cancelText="No" let:confirm={confirmThis}>
              <button aria-label="{$_('Delete')}"
                type="button"
                on:click={() => confirmThis(deleteOrder)}
                class="w-full flex justify-center p-3 border border-transparent text-sm text-white bg-error-600 hover:bg-error-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-error-600/50 disabled:text-white/50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
              </button>
              <span slot="title">{$_('Delete Order?')}</span>
              <span slot="description">{$_('You will not be able to revert this!')}<br />{$_('Are you sure to delete the record?')}</span>
            </Confirm>
          </Tooltip>
          <Tooltip title={$_('Print Order')} parentWidth="w-16" tipClasses="w-24">
            <button aria-label="{$_('Print Order')}"
              type="button"
              on:click={() => printNow('Order')}
              class="w-full flex justify-center p-3 border border-transparent text-sm text-white bg-sky-600 hover:bg-sky-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-sky-600/50 disabled:text-white/50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </button>
          </Tooltip>
          <Tooltip title={$_('Print Bill')} parentWidth="w-16" tipClasses="w-20">
            <button aria-label="{$_('Print Bill')}"
              type="button"
              on:click={() => printNow('Bill')}
              class="w-full flex justify-center p-3 border border-transparent text-sm text-white bg-primary-600 hover:bg-primary-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-primary-600/50 disabled:text-white/50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </button>
          </Tooltip>
          <Tooltip title={$_('Finalize')} parentWidth="w-1/3 flex grow" tipClasses="w-20">
            <button
              type="button"
              on:click={() => showPaymentModal()}
              class="w-full h-full justify-self-stretch self-stretch py-3 px-4 border border-transparent text-sm text-white bg-green-600 hover:bg-green-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-300 disabled:bg-green-600/50 disabled:text-white/50 items-center"
            >
              {$_('Payment')}
            </button>
          </Tooltip>
        </div>

        <!-- <div class="w-full flex items-stretch justify-stretch">
          <div class="w-1/3 flex flex-col items-stretch">
            <Tooltip title="{$_('Put order on hold')}" tipClasses="w-40">
              <button
              type="button"
                on:click="{() => holdOrder()}"
                class="w-full flex justify-center py-2 px-4 border border-transparent text-sm text-white bg-yellow-600 hover:bg-yellow-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-300 disabled:bg-yellow-600/50 disabled:text-white/50"
                >{$_('Hold')}</button>
            </Tooltip>
            <Tooltip title="{$_('Delete order')}" tipClasses="w-28">
              <button
              type="button"
                on:click="{() => deleteOrder()}"
                class="w-full flex justify-center py-2 px-4 border border-transparent text-sm text-white bg-error-600 hover:bg-error-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-error-600/50 disabled:text-white/50"
                >{$_('Delete')}</button>
            </Tooltip>
          </div>
          <div class="w-1/3 flex flex-col items-stretch">
            <Tooltip title="{$_('Print Order')}" tipClasses="w-28">
              <button
              type="button"
                on:click="{() => printNow('order')}"
                class="w-full flex justify-center py-2 px-4 border border-transparent text-sm text-white bg-primary-600 hover:bg-primary-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-primary-600/50 disabled:text-white/50">
                <svg xmlns="http://www.w3.org/2000/svg" class="mr-2 h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
                    clip-rule="evenodd"></path>
                </svg>
                {$_('Order')}
              </button>
            </Tooltip>
            <Tooltip title="{$_('Print Bill')}" tipClasses="w-28">
              <button
              type="button"
                on:click="{() => printNow('bill')}"
                class="w-full flex justify-center py-2 px-4 border border-transparent text-sm text-white bg-primary-600 hover:bg-primary-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-error-300 disabled:bg-primary-600/50 disabled:text-white/50">
                <svg xmlns="http://www.w3.org/2000/svg" class="mr-2 h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z"
                    clip-rule="evenodd"></path>
                </svg>
                {$_('Bill')}
              </button>
            </Tooltip>
          </div>
          <Tooltip title="{$_('Finalize')}" parentWidth="w-1/3" tipClasses="w-28">
            <button
            type="button"
              class="w-full h-full place-self-center justify-self-stretch self-stretch py-2 px-4 border border-transparent text-sm text-white bg-green-600 hover:bg-green-700 ring-inset focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-300 disabled:bg-green-600/50 disabled:text-white/50 items-center"
              >{$_('Payment')}</button>
          </Tooltip>
        </div> -->
      </div>
    </form>
  {:else}
    <div class="w-full h-page flex flex-col items-center justify-center">
      <h1 class="text-xl font-extralight text-dark-500 dark:text-dark-400">{$_('Empty Order')}</h1>
      <button type="button" class="btn-default mt-6">{$_('Add Order')}</button>
    </div>
  {/if}
</div>

{#if paymentModal}
  <Modal on:close={() => (paymentModal = false)} closeable={false} backdrop={false} maxWidth="max-w-md">
    <div class="print:hidden flex items-start justify-between -mx-6 -mt-6 mb-4 p-4 sm:px-6 border-b dark:border-dark-700">
      <div>
        <h3 class="text-lg leading-6 font-medium">{$_('Finalize Sale')}</h3>
        <p class="mt-1 max-w-2xl text-sm text-dark-500 dark:text-dark-400">{$_('Please fill the payment to finalize sale.')}</p>
      </div>

      <button
        type="button"
        on:click={() => (paymentModal = false)}
        class="print:hidden bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 dark:hover:text-dark-300 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
      >
        <span class="sr-only">{$_('Close')}</span>
        <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
    <div class="flex-1 flex flex-col ltr:text-left rtl:text-right">
      <div class="flex flex-auto flex-col justify-between">
        <dl class="grid grid-cols-1 gap-x-6 gap-y-3">
          <dt class="col-end-1 font-semibold">{$_('Grand Total')}</dt>
          <dd class="ltr:text-right rtl:text-left font-bold">{format_number(sale.grand_total)}</dd>
          <dt class="col-end-1 font-semibold">{$_('Rounding')}</dt>
          <dd class="ltr:text-right rtl:text-left font-bold">{format_number(sale.rounding)}</dd>
          <dt class="col-end-1 font-bold text-xl">{$_('Payable')}</dt>
          <dd class="ltr:text-right rtl:text-left font-extrabold text-xl">
            {format_number(sale.grand_total + sale.rounding)}
          </dd>
          <dt class="col-end-1 font-semibold">{$_('Paying')}</dt>
          <dd class="ltr:text-right rtl:text-left font-bold">{format_number(payment.paying)}</dd>
          <dt class="col-end-1 font-semibold">{$_('Change')}</dt>
          <dd class="ltr:text-right rtl:text-left font-bold">{format_number(payment.paying - sale.grand_total - sale.rounding)}</dd>
        </dl>
      </div>

      <span class="mt-6 relative z-0 flex w-full justify-center shadow-xs rounded-md">
        {#each noteOptions as opt, i}
          <button
            type="button"
            on:click={() => updateCash(opt, i)}
            class="{i
              ? '-mx-px'
              : 'ltr:rounded-l-md rtl:rounded-r-md'} relative inline-flex items-center px-6 py-3 border border-dark-300 dark:border-dark-700 bg-white dark:bg-dark-800 font-medium text-dark-700 dark:text-dark-200 hover:bg-dark-50 dark:hover:bg-dark-700 ring-inset focus:z-10 focus:mx-0 focus:outline-hidden focus:ring-1 focus:ring-primary-500 focus:border-primary-500 dark:focus:border-primary-500"
          >
            {#if noteCounts[i]}
              <span
                class="absolute top-0 ltr:right-0 rtl:left-0 text-xs py-px px-1 ltr:rounded-bl rtl:rounded-br bg-dark-200 dark:bg-dark-700"
              >
                {noteCounts[i]}
              </span>
            {/if}
            {opt}
          </button>
        {/each}
        <button aria-label="{$_('Clear Notes')}"
          type="button"
          on:click={() => clearNotes()}
          class="relative inline-flex items-center px-5 py-3 border border-transparent bg-error-500 font-medium text-white hover:bg-error-600 ring-inset focus:z-10 focus:outline-hidden focus:ring-1 focus:ring-primary-500 focus:border-primary-500 dark:focus:border-primary-500 ltr:rounded-r-md rtl:rounded-l-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clip-rule="evenodd"
            ></path>
          </svg>
        </button>
      </span>

      <div class="mt-6 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
        <div class="sm:col-span-3">
          <label for="amount" class="label"> {$_('Amount')} </label>
          <div class="mt-1">
            <input type="number" step="0.01" bind:value={payment.amount} name="amount" id="amount" class="input" />
          </div>
          <FormError errors={form_errors} key="amount" />
        </div>
        <div class="sm:col-span-3">
          <label for="method" class="label"> {$_('Payment method')} </label>
          <div class="mt-1">
            <Select id="method" placeholder="" bind:value={payment.method} suggestions={[...$_app_settings.payment_methods, 'Gift Card']} />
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

      <div class="-mx-6 -mb-6 mt-6">
        <div class="-mt-px flex divide-x divide-dark-200 dark:divide-dark-700">
          <div class="w-0 flex-1 flex">
            <button
              type="button"
              on:click={() => (paymentModal = false)}
              class="relative ltr:-mr-px rtl:-ml-px w-0 flex-1 inline-flex items-center justify-center py-4 text-sm font-medium border border-transparent ltr:rounded-bl-lg rtl:rounded-br-lg hover:text-dark-500 dark:hover:text-dark-400 bg-dark-100 dark:bg-dark-800 ring-inset focus:outline-hidden"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clip-rule="evenodd"
                ></path>
              </svg>
              <span class="ltr:ml-3 rtl:mr-3">{$_('Cancel')}</span>
            </button>
          </div>
          <div class="-ml-px w-0 flex-1 flex">
            <button
              type="button"
              on:click={() => handleSubmit()}
              class="relative w-0 flex-1 inline-flex items-center justify-center py-4 text-sm font-medium border border-transparent ltr:rounded-br-lg rtl:rounded-bl-lg hover:text-dark-500 dark:hover:text-dark-400 bg-dark-200 dark:bg-black ring-inset"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clip-rule="evenodd"
                ></path>
              </svg>
              <span class="ltr:ml-3 rtl:mr-3">{$_('Submit')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Modal>
{/if}

{#if showModal}
  <Modal on:close={() => hideItemModal()} closeable={false} maxWidth="max-w-lg">
    {#if selected}
      <div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden">
        <div class="flex items-center justify-between border-b border-dark-200 dark:border-dark-700 py-4 px-6">
          <h1 class="text-lg font-medium leading-6 sm:truncate">
            {selected.name}
          </h1>
          <button
            type="button"
            on:click={hideItemModal}
            class="bg-white dark:bg-dark-900 rounded-md text-dark-400 hover:text-dark-500 focus:outline-hidden focus:ring-2 focus:ring-offset-0 focus:ring-primary-500"
          >
            <span class="sr-only">{$_('Close')}</span>
            <svg
              class="h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="pt-4 px-4 sm:px-6">
          <div class="gap-y-6 grid grid-cols-2 gap-x-4">
            <div>
              <label for="quantity" class="label"> {$_('Quantity')} </label>
              <div class="mt-1">
                <!-- <input step="0.01" id="quantity" type="number" name="quantity" class="input" bind:value="{selected.quantity}" /> -->
                <InputNumber bind:value={selected.quantity} width="w-full" />
              </div>
              <FormError errors={form_errors} key="quantity" />
            </div>

            <div>
              <label for="price" class="label"> {$_('Price')} </label>
              <div class="mt-1">
                <input step="0.01" id="price" type="number" name="price" class="input" bind:value={selected.price} />
              </div>
              <FormError errors={form_errors} key="price" />
            </div>

            <div>
              <label for="discount" class="label"> {$_('Discount')} </label>
              <div class="mt-1">
                <input id="discount" type="text" class="input" name="discount" on:keypress={onlyDiscount} bind:value={selected.discount} />
              </div>
              <FormError errors={form_errors} key="discount" />
            </div>

            {#if taxes && taxes.length}
              <div>
                <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                <div class="mt-1">
                  <Select placeholder="" id="tax_method" bind:value={selected.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                </div>
                <FormError errors={form_errors} key="tax_method" />
              </div>

              <div class="col-span-2">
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
                    bind:value={itaxes}
                    on:update={e => (selected.taxes = e.detail?.map(t => t.id))}
                  />
                </div>
                <FormError errors={form_errors} key="taxes" />
              </div>
            {/if}

            {#if units && units.length}
              <div class="col-span-2">
                <label for="unit" class="label"> {$_('Unit')} </label>
                <div class="mt-1">
                  <Select
                    id="unit"
                    placeholder=""
                    labelKey="name"
                    valueKey="code"
                    bind:value={unit}
                    clearable={false}
                    searchable={false}
                    suggestions={units}
                    on:update={e => (selected.unit_name = e.detail.name)}
                  />
                </div>
                <FormError errors={form_errors} key="unit" />
              </div>
            {/if}

            <div class="col-span-2 border-t dark:border-dark-700 -mx-6 py-4 px-6">
              <div class="flex justify-end">
                <!-- <button type="button" class="btn-secondary" on:click="{() => hideItemModal()}"> {$_('Cancel')} </button> -->
                <button type="button" on:click={() => updateItem()} class="ltr:ml-3 rtl:mr-3 btn-default"> {$_('Update')} </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </Modal>
{/if}

{#if addCustomer}
  <Modal on:close={() => (addCustomer = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <CustomerForm customer={newCustomer} pos={true} on:done={() => (addCustomer = false)} on:close={() => (addCustomer = false)} />
  </Modal>
{/if}

{#if showCustomer}
  <Modal on:close={() => (showCustomer = false)} maxWidth="max-w-sm">
    <div class="-mt-1 flex flex-col">
      <h3 class="font-bold mb-2">{order_customer.name}</h3>
      {#if order_customer.company}
        <h4 class="text-sm mb-2">{order_customer.company}</h4>
      {/if}
      <table class="-mx-2 min-w-full divide-y divide-dark-200 dark:divide-dark-700">
        <tbody>
          {#if order_customer.email}
            <tr>
              <td class="px-2 py-1">{$_('Email')}</td>
              <td class="px-2 py-1">{order_customer.email}</td>
            </tr>
          {/if}
          <tr>
            <td class="px-2 py-1">{$_('Phone')}</td>
            <td class="px-2 py-1">{order_customer.phone}</td>
          </tr>
          {#if order_customer.state || order_customer.country}
            <tr>
              <td class="px-2 py-1">{$_('Address')}</td>
              <td class="px-2 py-1">
                {order_customer.address || ''}
                {order_customer.state_name || ''}
                {order_customer.country_name || ''}
              </td>
            </tr>
          {/if}
          {#if order_customer.due_limit}
            <tr>
              <td class="px-2 py-1">{$_('Due Limit')}</td>
              <td class="px-2 py-1">{format_number(order_customer.due_limit)}</td>
            </tr>
          {/if}
          {#if order_customer.balance}
            {#if order_customer.balance > 0}
              <tr>
                <td class="px-2 py-1">{$_('Due')}</td>
                <td class="px-2 py-1">
                  <a class="font-bold" use:link href={`/payments?add=yes&type=Customer&customer=${order_customer.id}`}>
                    {format_number(order_customer.balance)}
                  </a>
                </td>
              </tr>
            {:else}
              <tr>
                <td class="px-2 py-1">{$_('Advance')}</td>
                <td class="px-2 py-1">
                  <strong>{format_number(0 - order_customer.balance)}</strong>
                </td>
              </tr>
            {/if}
          {/if}
        </tbody>
      </table>
    </div>
  </Modal>
{/if}
