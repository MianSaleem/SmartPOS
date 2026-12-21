<script lang="ts">
import { onMount, tick } from 'svelte';
import { fly } from 'svelte/transition';
import SveltyPicker from 'svelty-picker';
import { validate } from 'class-validator';
import { push, link, replace } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import Modal from '@shared/Modal.svelte';
import { _state } from '@stores/AppState';
import { AppUser } from '@stores/AppUser';
import { Keeping } from '@models/Keeping';
import { _product } from '@stores/Product';
import { _keeping } from '@stores/Keeping';
import Select from '@shared/Select.svelte';
import { _customer } from '@stores/Customer';
import { _supplier } from '@stores/Supplier';
import Loading from '@shared/Loading.svelte';
import FormError from '@shared/FormError.svelte';
import { KeepingItem } from '@models/KeepingItem';
import InputNumber from '@shared/InputNumber.svelte';
import { notifications } from '@stores/Notifications';
import AutoComplete from '@shared/AutoComplete.svelte';
import { _app_settings, _settings } from '@stores/AppData';

import { _order_data } from '@app/Stores/OrderData';
import { format_number, generateReference, updateProductsTrail } from '@helpers/helpers';
import { calculateOrder, onlyDiscount, syncProductQuantityForKeeping } from '@helpers/Order';

let tax = null;
let taxes = [];
let units = [];
let unit = null;
let itaxes = [];
let item = null;
let customers = [];
let suppliers = [];
let loading = true;
let selected = null;
let customer = null;
let supplier = null;
let form_errors: {};
let old_keeping = null;
let showModal = false;
export let params = {};
let keeping = new Keeping();

$: {
  keeping = calculateOrder(keeping, taxes, customers, 'customer');
}

onMount(async () => {
  taxes = await _tax.$all();
  customers = await _customer.$all();
  suppliers = await _supplier.$all();

  if (params.id) {
    if (!$AppUser.admin && !$AppUser.manager) {
      replace('/keepings');
    }
    let s = await _keeping.$get(params.id);
    customer = customers.find(c => c.id == s.customer?.id || s.customer);
    old_keeping = { ...s, items: [...s.items.map(i => ({ product: i.product, quantity: i.quantity, base_quantity: i.base_quantity }))] };
    keeping.fromObject(s);
  }

  if (keeping.taxes) {
    tax = [...keeping.taxes];
    keeping.taxes = keeping.taxes?.map(t => t.id);
  }
  loading = false;
});

function shouldAdd() {
  return keeping.type == 'Return Sale' || keeping.type == 'Found Unknown';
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

function updateItem() {
  if (selected.quantity) {
    selected.all_taxes = taxes.filter(t => selected.taxes.includes(t.id));
    keeping.items = keeping.items.map(si => (si.id == selected.id ? selected : si));
  } else {
    keeping.items = keeping.items.filter(si => si.id != selected.id);
  }
  hideItemModal();
}

async function newReference() {
  keeping.reference = await generateReference('keepings');
}

function typeSelected(e) {
  // keeping.type = e.detail.value;
  keeping.items = keeping.items.map(i => {
    i.price = keeping.type == 'Return Sale' ? i.real_price : i.cost;
    return i;
  });
}

function handleProductSelect(event: any) {
  item = null;
  form_errors = {};
  let detail = event.detail;
  let i = keeping.items.find(si => si.id == detail.id);
  if (i) {
    i.quantity = Number(i.quantity) + 1;
    keeping.items = keeping.items.map(si => (si.id == i.id ? i : si));
  } else {
    detail.all_taxes = detail.taxes && detail.taxes.length ? [...detail.taxes] : [];
    detail.taxes = detail.all_taxes.filter(t => {
      if (t.state) {
        let customer = customers.find(c => c.id == keeping.customer);
        let same = customer && customer.state == $_app_settings.state;
        return t.same ? same : !same;
      }
      return true;
    });
    keeping.items = [
      ...keeping.items,
      {
        ...detail,
        quantity: 1,
        real_price: detail.price,
        available: detail.quantity,
        price: keeping.type == 'Return Sale' ? detail.price : detail.cost,
        taxes: detail.taxes && detail.taxes.length ? detail.taxes.map(t => t.id) : [],
      },
    ];
  }
  // setTimeout(() => {
  //   item = null;
  //   document.getElementById('search').value = '';
  //   document.getElementById('search').focus();
  // }, 10);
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
  if (!keeping.user) {
    keeping.user = $AppUser.id;
  }
  form_errors = await validate(keeping).then(errors => {
    form_errors = {};
    if (keeping.type == 'Return Sale' && !keeping.customer) {
      form_errors = { customer: $_('Customer should not be empty') };
    } else if (keeping.type == 'Return Purchase' && !keeping.supplier) {
      form_errors = { supplier: $_('Supplier should not be empty') };
    }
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

  if (keeping.customer == $_app_settings.default_customer) {
    form_errors = { customer: $_('You should not add keeping without payment for default customer') };
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }
  if (!keeping.reference) {
    keeping.reference = await generateReference('keepings');
  }

  let exists = await _keeping.$findByReference(keeping.reference, true);
  if (exists) {
    if (!keeping.id) {
      form_errors = { reference: $_('Reference is already used') };
      document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return form_errors;
    } else {
      let vp = await _keeping.$get(keeping.id);
      if (vp.reference != keeping.reference) {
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

  if (!$_app_settings.overselling && !shouldAdd()) {
    let out_of_stock = keeping.items.filter(i => i.out_of_stock);
    if (out_of_stock.length) {
      form_errors = { items: $_('{{x}} item(s) are out of stock.', { x: out_of_stock.length }) };
      return form_errors;
    }
  }

  keeping.items = keeping.items.map(i => {
    let productId = i.id ? i.id : i.product;
    let keepingItem = new KeepingItem();
    keepingItem.type = i.type;
    keepingItem.cost = i.cost;
    keepingItem.product = productId;
    keepingItem.code = i.code;
    keepingItem.name = i.name;
    keepingItem.price = i.price;
    keepingItem.taxes = i.taxes;
    keepingItem.all_taxes = i.all_taxes;
    keepingItem.total = i.total;
    keepingItem.comment = i.comment;
    keepingItem.quantity = i.quantity;
    keepingItem.tax_amount = i.tax_amount;
    keepingItem.tax_method = i.tax_method;
    keepingItem.unit_name = i.unit_name || null;
    keepingItem.unit = i.unit;
    if (i.type == 'Combo' && shouldAdd()) {
      keepingItem.items = i.items;
    }
    return keepingItem;
  });

  for await (const slItem of keeping.items) {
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
    let res = keeping.id ? await _keeping.$update(keeping.id, keeping) : await _keeping.$create(keeping);

    if (res.id) {
      if (old_keeping) {
        await syncProductQuantityForKeeping(old_keeping, shouldAdd(), true);
        if (old_keeping.type == 'Return Sale') {
          let customerId = old_keeping.customer?.id || old_keeping.customer;
          await _customer.$updateBalance(
            customerId,
            old_keeping.grand_total,
            false,
            'keeping',
            old_keeping.id,
            'Editing Keeping Return Sale'
          );
          await updateProductsTrail(old_keeping.items, 'withdraw', 'keeping', old_keeping.id, 'Editing Keeping Return Sale');
        } else if (old_keeping.type == 'Return Purchase') {
          let supplierId = old_keeping.supplier?.id || old_keeping.supplier;
          await _supplier.$updateBalance(
            supplierId,
            old_keeping.grand_total,
            false,
            'keeping',
            old_keeping.id,
            'Editing Keeping Return Purchase'
          );
          await updateProductsTrail(old_keeping.items, 'deposit', 'keeping', old_keeping.id, 'Editing Keeping Return Purchase');
        } else if (old_keeping.type == 'Damage Stock') {
          await updateProductsTrail(old_keeping.items, 'deposit', 'keeping', old_keeping.id, 'Editing Keeping Damage Stock');
        } else if (old_keeping.type == 'Expired Stock') {
          await updateProductsTrail(old_keeping.items, 'deposit', 'keeping', old_keeping.id, 'Editing Keeping Expired Stock');
        } else if (old_keeping.type == 'Found Unknown') {
          await updateProductsTrail(old_keeping.items, 'withdraw', 'keeping', old_keeping.id, 'Editing Keeping Found Unknown');
        }
      }
      await syncProductQuantityForKeeping(keeping, shouldAdd());
      if (keeping.type == 'Return Sale') {
        let customerId = keeping.customer?.id || keeping.customer;
        await _customer.$updateBalance(customerId, keeping.grand_total, true, 'keeping', res.id, 'Saved Keeping Return Sale');
        await updateProductsTrail(keeping.items, 'deposit', 'keeping', res.id, 'Saved Keeping Return Sale');
      } else if (keeping.type == 'Return Purchase') {
        let supplierId = keeping.supplier?.id || keeping.supplier;
        await _supplier.$updateBalance(supplierId, keeping.grand_total, true, 'keeping', res.id, 'Saved Keeping Return Purchase');
        await updateProductsTrail(keeping.items, 'withdraw', 'keeping', res.id, 'Saved Keeping Return Purchase');
      } else if (keeping.type == 'Damage Stock') {
        await updateProductsTrail(keeping.items, 'withdraw', 'keeping', res.id, 'Saved Keeping Damage Stock');
      } else if (keeping.type == 'Expired Stock') {
        await updateProductsTrail(keeping.items, 'withdraw', 'keeping', res.id, 'Saved Keeping Expired Stock');
      } else if (keeping.type == 'Found Unknown') {
        await updateProductsTrail(keeping.items, 'deposit', 'keeping', res.id, 'Saved Keeping Found Unknown');
      }
      notifications.success($_('Success!'), $_('Keeping has been saved.'));
      push('/keepings');
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<svelte:head>
  <title>{params.id ? $_('Edit Keeping') : $_('Create Keeping')} - {window.app_title}</title>
</svelte:head>

<form
  id="page"
  autocomplete="off"
  class="page -mb-12"
  on:submit|preventDefault={handleSubmit}
  out:fly|global={{ duration: 100, y: 25 }}
  in:fly|global={{ duration: 200, y: 25, delay: 100 }}
>
  <div class="border-dark-200 dark:border-dark-700 flex items-center justify-between border-b px-4 py-2 sm:px-6">
    <div class="min-w-0 flex-1 py-2">
      <h1 class="text-lg leading-6 font-medium sm:truncate">
        {keeping.id ? $_('Edit Keeping') : $_('Create Keeping')}
      </h1>
    </div>
    <a use:link href="/keepings" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('House Keepings')} </a>
  </div>

  <div id="listings" class="flex flex-1 flex-col items-stretch overflow-x-auto pb-4">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="divide-dark-200 dark:divide-dark-700 flex-1 divide-y px-6 py-4">
        <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
          <div>
            <p class="mt-1 text-sm">
              {$_(params.id ? 'Please fill the form to update keeping.' : 'Please fill the form to add new keeping.')}
            </p>

            <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
              <div class="sm:col-span-3">
                <label for="type" class="label"> {$_('Type')} </label>
                <div class="mt-1">
                  <Select
                    id="type"
                    on:update={typeSelected}
                    bind:value={keeping.type}
                    suggestions={['Return Sale', 'Return Purchase', 'Damage Stock', 'Expired Stock', 'Found Unknown']}
                  />
                </div>
                <FormError errors={form_errors} key="type" />
              </div>

              <div class="sm:col-span-3">
                <label for="date" class="label"> {$_('Date')} </label>
                <div class="mt-1">
                  <!-- <input type="date" bind:value="{keeping.date}" name="date" id="date" class="input" /> -->
                  <SveltyPicker inputClasses="input" format="yyyy-mm-dd" bind:value={keeping.date} />
                </div>
                <FormError errors={form_errors} key="date" />
              </div>

              <div class="sm:col-span-3">
                <label for="reference" class="label"> {$_('Reference')} </label>
                <div class="relative mt-1 rounded-md shadow-xs">
                  <input type="text" bind:value={keeping.reference} name="reference" id="reference" class="input" />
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

              {#if keeping.type == 'Return Sale'}
                <div class="sm:col-span-3">
                  <label for="customer" class="label"> {$_('Customer')} </label>
                  <div class="mt-1">
                    <Select id="customer" valueKey="id" labelKey="name" suggestions={customers} bind:value={keeping.customer} />
                  </div>
                  <FormError errors={form_errors} key="customer" />
                </div>
              {:else if keeping.type == 'Return Purchase'}
                <div class="sm:col-span-3">
                  <label for="supplier" class="label"> {$_('Supplier')} </label>
                  <div class="mt-1">
                    <Select id="supplier" valueKey="id" labelKey="name" suggestions={suppliers} bind:value={keeping.supplier} />
                  </div>
                  <FormError errors={form_errors} key="supplier" />
                </div>
              {/if}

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

                {#if keeping.items && keeping.items.length}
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
                              <!-- <div class="ltr:text-right rtl:text-left font-bold w-20">{$_('Discount')}</div> -->
                              <div class="w-20 font-bold ltr:text-right rtl:text-left">{$_('Tax')}</div>
                              <div class="w-20 font-bold ltr:text-right rtl:text-left">{$_('Subtotal')}</div>
                            </div>
                          </div>
                        </div>
                      </li>
                      {#each keeping.items as item, index}
                        <li transition:fly|global={{ duration: 200, y: -25 }}>
                          <div class="flex w-full min-w-0 flex-col gap-4 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                            <div class="flex w-full flex-1 items-center ltr:mr-4 ltr:-ml-4 rtl:-mr-4 rtl:ml-4">
                              <p class="mr-4 -ml-4 w-8 text-right">{index + 1}.</p>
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
                                <div class="w-20 ltr:text-right rtl:text-left">{format_number(item.tax_amount)}</div>
                                <div class="w-20 font-bold ltr:text-right rtl:text-left">{format_number(item.total)}</div>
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
                              <!-- <div class="ltr:text-right rtl:text-left w-20">
                                {#if keeping.order_discount_amount && keeping.product_discount_amount != keeping.total_discount_amount}
                                  <div>{format_number(keeping.product_discount_amount)}</div>
                                  <div class=" border-b dark:border-dark-700">
                                    + {format_number(keeping.order_discount_amount)}
                                  </div>
                                {/if}
                                <div class="font-bold">{format_number(keeping.total_discount_amount)}</div>
                              </div> -->
                              <div class="w-20 ltr:text-right rtl:text-left">
                                {#if keeping.order_tax_amount && keeping.product_tax_amount != keeping.total_tax_amount}
                                  <div>{format_number(keeping.product_tax_amount)}</div>
                                  <div class=" dark:border-dark-700 border-b">
                                    + {format_number(keeping.order_tax_amount)}
                                  </div>
                                {/if}
                                <div class="font-bold">{format_number(keeping.total_tax_amount)}</div>
                              </div>
                              <div class="w-20 ltr:text-right rtl:text-left">
                                {#if keeping.total != keeping.grand_total}
                                  <div>{format_number(keeping.total)}</div>
                                  <div class=" dark:border-dark-700 border-b">&nbsp;</div>
                                {/if}
                                <div class="font-bold">{format_number(keeping.grand_total)}</div>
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
                {#if keeping.type == 'Return Sale' || keeping.type == 'Return Purchase'}
                  <div class="sm:col-span-5">
                    <label for="tax" class="label"> {$_('Taxes')} </label>
                    <div class="mt-1">
                      <Select
                        id="tax"
                        valueKey="id"
                        labelKey="name"
                        multiple={true}
                        clearable={false}
                        suggestions={taxes}
                        searchable={false}
                        bind:value={keeping.taxes}
                      />
                    </div>
                  </div>
                  <div class="">
                    <label for="tax_method" class="label"> {$_('Tax Method')} </label>
                    <div class="mt-1">
                      <Select id="tax_method" bind:value={keeping.tax_method} suggestions={['Inclusive', 'Exclusive']} />
                    </div>
                    <FormError errors={form_errors} key="tax_method" />
                  </div>
                {/if}
              {/if}

              <div class="sm:col-span-6">
                <label for="note" class="label"> {$_('Note')} </label>
                <div class="mt-1">
                  <textarea rows="3" bind:value={keeping.note} name="note" id="note" class="input"></textarea>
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
        <a use:link href="/keepings" class="btn-secondary"> {$_('Cancel')} </a>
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
                    current={null}
                    multiple={true}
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
                      clearable={false}
                      searchable={false}
                      suggestions={units}
                      bind:value={selected.unit}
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
