<script lang="ts">
import { onMount, tick } from 'svelte';
import { fly } from 'svelte/transition';
import SveltyPicker from 'svelty-picker';
import { validate } from 'class-validator';
import { push, link, replace } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import { Sale } from '@models/Sale';
import { _sale } from '@stores/Sale';
import Modal from '@shared/Modal.svelte';
import { _state } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import { _product } from '@stores/Product';
import Select from '@shared/Select.svelte';
import { SaleItem } from '@models/SaleItem';
import { _customer } from '@stores/Customer';
import { Customer } from '@models/Customer';
import CustomerForm from '../Customer/Form.svelte';
import Loading from '@shared/Loading.svelte';
import FormError from '@shared/FormError.svelte';
import InputNumber from '@shared/InputNumber.svelte';
import { notifications } from '@stores/Notifications';
import AutoComplete from '@shared/AutoComplete.svelte';
import { _app_settings, _settings } from '@stores/AppData';

import { _order_data } from '@app/Stores/OrderData';
import { format_currency, generateReference, updateProductsTrail } from '@helpers/helpers';
import { calculateOrder, onlyDiscount, syncProductQuantity } from '@helpers/Order';

let tax = null;
let taxes = [];
let units = [];
let unit = null;
let itaxes = [];
let item = null;
let customers = [];
let loading = true;
let selected = null;
let customer = null;
let form_errors: {};
let old_sale = null;
let showModal = false;
let sale = new Sale();
export let params = {};

let addCustomer = false;
let newCustomer = new Customer();
let selectedCustomer: any = null; // forces the Select to show a customer added from the modal

function openAddCustomer() {
  newCustomer = new Customer();
  addCustomer = true;
}

async function customerAdded(e: CustomEvent<any>) {
  // rel.save() only returns { id, rev }, so load the full record to show and use it (state for taxes)
  const saved = e.detail?.id ? await _customer.$get(e.detail.id) : null;
  if (!saved?.id) return;
  customers = [...customers.filter(c => c.id != saved.id), saved];
  customer = saved;
  selectedCustomer = saved;
  sale.customer = saved.id;
}

$: {
  sale = calculateOrder(sale, taxes, customers, 'customer');
}

onMount(async () => {
  taxes = await _tax.$all();
  customers = await _customer.$all();

  if (params.id) {
    if (!$AppUser.admin && !$AppUser.manager) {
      replace('/sales');
    }
    let s = await _sale.$get(params.id);

    customer = customers.find(c => c.id == (s.customer?.id || s.customer));
    old_sale = { ...s, items: [...s.items.map(i => ({ product: i.product, quantity: i.quantity, base_quantity: i.base_quantity }))] };
    s.customer = customer.id;
    sale.fromObject(s);
    // } else {
    //   customer = customers.find(c => c.id == $_app_settings.default_customer);
    //   sale.customer = customer?.id;
  }

  if (sale.taxes) {
    tax = [...sale.taxes];
    sale.taxes = sale.taxes?.map(t => t.id);
  }
  loading = false;
});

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

function updateItem() {
  if (selected.quantity) {
    selected.all_taxes = taxes.filter(t => selected.taxes.includes(t.id));
    sale.items = sale.items.map(si => (si.id == selected.id ? selected : si));
  } else {
    sale.items = sale.items.filter(si => si.id != selected.id);
  }
  hideItemModal();
}

async function newReference() {
  sale.reference = await generateReference('sales');
}

async function handleProductSelect(event: any) {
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
  // setTimeout(() => {
  //   item = null;
  //   document.getElementById('search').value = '';
  //   document.getElementById('search').focus();
  // }, 10);
  await tick();
  setTimeout(() => {
    document.getElementById('product-search')?.focus();
  }, 100);
}

async function searchProducts(q: string) {
  return await _product.$searchProducts(q);
  // let res = await _product.$searchProducts(q);
  // if (res.length == 1) {
  //   let event = { detail: { ...res[0] } };
  //   handleProductSelect(event);
  //   setTimeout(() => (document.getElementById('search').value = ''), 10);
  //   return [];
  // }
  // return res;
}

async function handleSubmit() {
  if (!sale.user) {
    sale.user = $AppUser.id;
  }
  form_errors = await validate(sale).then(errors => {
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

  if (sale.customer == $_app_settings.default_customer) {
    form_errors = { customer: $_('You should not add sale without payment for default customer.') };
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }
  if (!sale.reference) {
    sale.reference = await generateReference('sales');
  }

  let exists = await _sale.$findByReference(sale.reference, true);
  if (exists) {
    if (!sale.id) {
      form_errors = { reference: $_('Reference is already used') };
      document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return form_errors;
    } else {
      let vp = await _sale.$get(sale.id);
      if (vp.reference != sale.reference) {
        form_errors = { reference: $_('Reference is already used') };
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }
  }

  if (Object.keys(form_errors).length) {
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }

  if (!$_app_settings.overselling) {
    let out_of_stock = sale.items.filter(i => i.out_of_stock);
    if (out_of_stock.length) {
      form_errors = { items: $_('{{x}} item(s) are out of stock.', { x: out_of_stock.length }) };
      return form_errors;
    }
  }

  let cId = sale.customer?.id || sale.customer;
  let customerD = await _customer.$get(cId);
  if (customerD && customerD.due_limit && Number(customerD.balance) + Number(sale.grand_total) > Number(customerD.due_limit)) {
    form_errors = { customer: $_('Customer due limit of {{x}} is reached', { x: format_currency(customerD.due_limit) }) };
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }
  let badPrices = {};
  sale.items = sale.items.map(i => {
    if (i.min_price && i.price < i.min_price) {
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
    form_errors['items'] = { errors: {}, error: $_('{{x}} item(s) price is lower than allowed.', { x: badItems.length }) };
    badItems.map(x => {
      form_errors.items.errors[x] = $_('Item price is lower than allowed.');
    });
    return form_errors;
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
    let res = sale.id ? await _sale.$update(sale.id, sale) : await _sale.$create(sale);

    if (res.id) {
      if (old_sale && old_sale.status == 'Completed') {
        await syncProductQuantity(old_sale, 'sale', true);
        let customerId = old_sale.customer?.id || old_sale.customer;
        await _customer.$updateBalance(customerId, old_sale.grand_total, true, 'sale', old_sale.id, 'Editing Sale');
        await updateProductsTrail(old_sale.items, 'deposit', 'sale', old_sale.id, 'Editing Sale');
      }
      if (sale.status == 'Completed') {
        await syncProductQuantity(sale);
        let customerId = sale.customer?.id || sale.customer;
        await _customer.$updateBalance(customerId, sale.grand_total, false, 'sale', res.id, 'Sale Saved');
        await updateProductsTrail(sale.items, 'withdraw', 'sale', res.id, 'Sale Saved');
      }
      notifications.success($_('Success!'), $_('Sale has been saved.'));
      push('/sales');
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<svelte:head>
  <title>{params.id ? $_('Edit Sale') : $_('Create Sale')} - {window.app_title}</title>
</svelte:head>

<form
  id="page"
  autocomplete="off"
  class="page -mb-12"
  out:fly|global={{ duration: 100, y: 25 }}
  on:submit|preventDefault={handleSubmit}
  in:fly|global={{ duration: 200, y: 25, delay: 100 }}
>
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1 py-2">
      <h1 class="text-lg leading-6 font-medium sm:truncate">
        {sale.id ? $_('Edit Sale') : $_('Create Sale')}
      </h1>
    </div>
    <a use:link href="/sales" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Sales')} </a>
  </div>

  <div id="listings" class="flex flex-1 flex-col items-stretch overflow-x-auto pb-4">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="divide-dark-200 dark:divide-dark-700 flex-1 divide-y px-6 py-4">
        <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
          <div>
            <p class="mt-1 text-sm">
              {$_(params.id ? 'Please fill the form to update sale.' : 'Please fill the form to add new sale.')}
            </p>

            <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
              <div class="sm:col-span-3">
                <label for="date" class="label"> {$_('Date')} </label>
                <div class="mt-1">
                  <!-- <input type="date" bind:value="{sale.date}" name="date" id="date" class="input" /> -->
                  <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={sale.date} />
                </div>
                <FormError errors={form_errors} key="date" />
              </div>

              <div class="sm:col-span-3">
                <label for="reference" class="label"> {$_('Reference')} </label>
                <div class="relative mt-1 rounded-md shadow-xs">
                  <input type="text" bind:value={sale.reference} name="reference" id="reference" class="input" />
                  <button
                    aria-label={$_('Generate')}
                    type="button"
                    on:click={newReference}
                    class="text-dark-500 dark:text-dark-400 hover:text-dark-700 dark:hover:text-dark-300 hover:bg-dark-200 dark:hover:bg-dark-900 absolute inset-y-0 flex items-center rounded-r-md px-3 ltr:right-0 rtl:left-0"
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
                <FormError errors={form_errors} key="reference" />
              </div>

              <div class="sm:col-span-3">
                <label for="customer" class="label"> {$_('Customer')} </label>
                <div class="mt-1 flex">
                  <div class="relative flex grow items-stretch focus-within:z-10">
                    <Select
                      id="customer"
                      valueKey="id"
                      labelKey="name"
                      extraClass="input-group"
                      suggestions={customers}
                      bind:value={sale.customer}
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

              <div class="sm:col-span-3">
                <label for="status" class="label"> {$_('Status')} </label>
                <div class="mt-1">
                  <Select id="status" bind:value={sale.status} suggestions={['Pending', 'Completed']} />
                </div>
                <FormError errors={form_errors} key="status" />
              </div>

              <div class="border-dark-200 dark:border-dark-700 rounded-md border p-3 sm:col-span-6 lg:p-4">
                <AutoComplete
                  labelKey="name"
                  id="product-search"
                  hideEmptyState={true}
                  loadOptions={searchProducts}
                  on:select={handleProductSelect}
                  placeholder={$_('Scan barcode or type to search product')}
                />
                {#if form_errors && form_errors.items && form_errors.items.error}
                  <p class="text-error-500 text-sm">
                    {form_errors.items.error}
                  </p>
                {/if}

                {#if sale.items && sale.items.length}
                  <div class="mt-6">
                    <ol class="divide-dark-200 dark:divide-dark-700 divide-y">
                      <li class="hidden lg:block">
                        <div class="flex w-full min-w-0 flex-col gap-4 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                          <div class="mr-4 -ml-3 flex w-full flex-1 items-center">
                            {$_('Product')}
                          </div>
                          <div class="-mr-4 flex flex-col items-center gap-4 sm:flex-row sm:justify-end lg:max-w-2xl">
                            <div class="flex w-full items-center justify-end gap-4">
                              <p class="w-24 font-normal">{$_('Price')}</p>
                              <p class="w-24 text-center font-normal">{$_('Qty')}</p>
                            </div>
                            <div class="flex w-full items-center justify-end gap-4">
                              <div class="w-20 font-bold ltr:text-right rtl:text-left">{$_('Discount')}</div>
                              <div class="w-20 font-bold ltr:text-right rtl:text-left">{$_('Tax')}</div>
                              <div class="w-20 font-bold ltr:text-right rtl:text-left">{$_('Subtotal')}</div>
                            </div>
                          </div>
                        </div>
                      </li>
                      {#each sale.items as item, index}
                        <li transition:fly|global={{ duration: 200, y: -25 }}>
                          <div class="flex w-full min-w-0 flex-col gap-4 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                            <div class="flex w-full flex-1 items-center ltr:mr-4 ltr:-ml-4 rtl:-mr-4 rtl:ml-4">
                              <p class="w-8 ltr:mr-4 ltr:-ml-4 ltr:text-right rtl:-mr-4 rtl:ml-4 rtl:text-left">{index + 1}.</p>
                              <button
                                type="button"
                                on:click={() => showItemModal(item)}
                                class="hover:bg-dark-100 dark:hover:bg-dark-900 -ml-2 rounded-md px-2 transition-all hover:-my-1 hover:py-1 focus:border-transparent focus:ring-0 focus:outline-hidden"
                              >
                                {item.name} ({item.code})
                              </button>
                            </div>
                            <div class="-mr-4 flex flex-col items-center gap-4 sm:flex-row sm:justify-end lg:max-w-2xl">
                              <div class="flex w-full items-center justify-end gap-4 sm:w-auto">
                                <p class="w-1/2 font-normal sm:w-24">
                                  <input
                                    id="price"
                                    step="0.01"
                                    name="price"
                                    type="number"
                                    class="input"
                                    bind:value={item.price}
                                    placeholder={$_('Price')}
                                  />
                                </p>
                                <p class="w-1/2 font-normal sm:w-24">
                                  <InputNumber bind:value={item.quantity} />
                                </p>
                              </div>
                              <div class="flex w-full items-center justify-end gap-4 sm:w-auto">
                                <div class="w-20 ltr:text-right rtl:text-left">{format_currency(item.discount_amount)}</div>
                                <div class="w-20 ltr:text-right rtl:text-left">{format_currency(item.tax_amount)}</div>
                                <div class="w-20 font-bold ltr:text-right rtl:text-left">{format_currency(item.total)}</div>
                              </div>
                            </div>
                          </div>
                          {#if !$_app_settings.overselling && item.out_of_stock}
                            <div class="text-error-500 -mt-3 mb-2 ltr:ml-4 rtl:mr-4">
                              {item.available <= 0 ? $_('Item is out of stock.') : $_('Item does not have the ordered quantity.')}
                            </div>
                          {/if}
                          {#if form_errors && form_errors.items && form_errors.items.errors && form_errors.items.errors[item.code]}
                            <div class="text-error-500 -mt-3 mb-2 ltr:ml-4 rtl:mr-4">
                              {form_errors.items.errors[item.code]}
                            </div>
                          {/if}
                        </li>
                      {/each}
                      <li>
                        <div class="flex w-full min-w-0 flex-col gap-4 px-4 py-3 sm:flex-row sm:px-6 lg:items-end lg:justify-between">
                          <div class="mr-4 -ml-3 hidden w-full flex-1 items-center sm:flex">
                            {$_('Total')}
                          </div>
                          <div class="-mr-4 flex flex-col items-center justify-end gap-4 sm:flex-row lg:max-w-2xl">
                            <div></div>
                            <div class="flex w-full items-end justify-end gap-4">
                              <div class="w-20 ltr:text-right rtl:text-left">
                                {#if sale.order_discount_amount && sale.product_discount_amount != sale.total_discount_amount}
                                  <div>{format_currency(sale.product_discount_amount)}</div>
                                  <div class=" dark:border-dark-700 border-b">
                                    + {format_currency(sale.order_discount_amount)}
                                  </div>
                                {/if}
                                <div class="font-bold">{format_currency(sale.total_discount_amount)}</div>
                              </div>
                              <div class="w-20 ltr:text-right rtl:text-left">
                                {#if sale.order_tax_amount && sale.product_tax_amount != sale.total_tax_amount}
                                  <div>{format_currency(sale.product_tax_amount)}</div>
                                  <div class=" dark:border-dark-700 border-b">
                                    + {format_currency(sale.order_tax_amount)}
                                  </div>
                                {/if}
                                <div class="font-bold">{format_currency(sale.total_tax_amount)}</div>
                              </div>
                              <div class="w-20 ltr:text-right rtl:text-left">
                                {#if sale.total != sale.grand_total}
                                  <div>{format_currency(sale.total)}</div>
                                  <div class=" dark:border-dark-700 border-b">&nbsp;</div>
                                {/if}
                                <div class="font-bold">{format_currency(sale.grand_total)}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    </ol>
                  </div>
                {/if}
              </div>

              {#if taxes && taxes.length}
                <div class="sm:col-span-5">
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
                      bind:value={sale.taxes}
                    />
                  </div>
                </div>

                <div class="">
                  <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                  <div class="mt-1">
                    <Select id="tax_method" bind:value={sale.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                  </div>
                  <FormError errors={form_errors} key="tax_method" />
                </div>
              {/if}

              <div class="sm:col-span-3">
                <label for="discount" class="label"> {$_('Discount')} </label>
                <div class="mt-1">
                  <input type="text" on:keydown={onlyDiscount} bind:value={sale.discount} id="discount" class="input" />
                </div>
                <FormError errors={form_errors} key="discount" />
              </div>

              <div class="sm:col-span-3">
                <label for="due_date" class="label"> {$_('Due Date')} </label>
                <div class="mt-1">
                  <!-- <input type="date" bind:value="{sale.due_date}" name="due_date" id="due_date" class="input" /> -->
                  <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={sale.due_date} />
                </div>
                <FormError errors={form_errors} key="due_date" />
              </div>

              <div class="sm:col-span-6">
                <label for="note" class="label"> {$_('Note')} </label>
                <div class="mt-1">
                  <textarea rows="3" bind:value={sale.note} name="note" id="note" class="input"></textarea>
                </div>
                <FormError errors={form_errors} key="note" />
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
  {#if !loading}
    <div class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-full self-end border-t px-6 pt-2 pb-2.5">
      <div class="flex justify-end">
        <a use:link href="/sales" class="btn-secondary"> {$_('Cancel')} </a>
        <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
      </div>
    </div>
  {/if}
</form>

{#if showModal}
  <Modal on:close={() => hideItemModal()} closeable={false} maxWidth="max-w-lg">
    {#if selected}
      <div class="-m-6 flex-1 overflow-y-auto focus:outline-hidden">
        <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-6 py-4">
          <h1 class="text-lg leading-6 font-medium sm:truncate">
            {selected.name}
          </h1>
          <button
            type="button"
            on:click={hideItemModal}
            class="dark:bg-dark-900 text-dark-400 hover:text-dark-500 focus:ring-primary-500 rounded-md bg-white focus:ring-2 focus:ring-offset-0 focus:outline-hidden"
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

        <div class="px-4 pt-4 sm:px-6">
          <div class="grid grid-cols-2 gap-x-4 gap-y-6">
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
                <input type="text" id="discount" class="input" name="discount" on:keypress={onlyDiscount} bind:value={selected.discount} />
              </div>
              <FormError errors={form_errors} key="discount" />
            </div>

            {#if taxes && taxes.length}
              <div>
                <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                <div class="mt-1">
                  <Select id="tax_method" bind:value={selected.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                </div>
                <FormError errors={form_errors} key="tax_method" />
              </div>

              <div class="col-span-2">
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
                    bind:value={selected.taxes}
                  />
                </div>
                <FormError errors={form_errors} key="taxes" />
              </div>
            {/if}

            {#if units && units.length}
              {#if units.length}
                <div class="col-span-2">
                  <label for="unit" class="label"> {$_('Unit')} </label>
                  <div class="mt-1">
                    <Select
                      id="unit"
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
            {/if}

            <div class="dark:border-dark-700 col-span-2 -mx-6 border-t px-6 py-4">
              <div class="flex justify-end">
                <!-- <button type="button" class="btn-secondary" on:click="{() => hideItemModal()}"> {$_('Cancel')} </button> -->
                <button type="button" on:click={() => updateItem()} class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Update')} </button>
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
    <CustomerForm customer={newCustomer} on:done={customerAdded} on:close={() => (addCustomer = false)} />
  </Modal>
{/if}
