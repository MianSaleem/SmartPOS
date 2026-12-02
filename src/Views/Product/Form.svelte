<script lang="ts">
import { onMount, tick } from 'svelte';
import { fly } from 'svelte/transition';
import { validate } from 'class-validator';
import { notifyUnshownErrors } from '@helpers/formErrors';
import { push, pop, link } from 'svelte-spa-router';

import { _ } from '@app/i18n';
import { _tax } from '@stores/Tax';
import { _unit } from '@stores/Unit';
import { AppUser } from '@stores/AppUser';
import { Product } from '@models/Product';
import { _product } from '@stores/Product';
import Select from '@shared/Select.svelte';
import { _category } from '@stores/Category';
import Loading from '@shared/Loading.svelte';
import FormError from '@shared/FormError.svelte';
import { notifications } from '@stores/Notifications';
import AutoComplete from '@shared/AutoComplete.svelte';
import Modal from '@shared/Modal.svelte';
import { Category } from '@models/Category';
import CategoryForm from '../Category/Form.svelte';
import { Unit } from '@models/Unit';
import UnitForm from '../Unit/Form.svelte';

let units = [];
let taxes = [];
let items = [];
let tax = null;
let unit = null;
let type = null;
let item = null;
let photo = null;
let loading = true;
let category = null;
let addCategory = false;
let newCategory = new Category();
let selectedCategory: any = null; // forces the Select to show a category added from the modal

function openAddCategory() {
  newCategory = new Category();
  addCategory = true;
}

async function categoryAdded(e: CustomEvent<any>) {
  // rel.save() only returns { id, rev }, so load the full record (name, subcategories) to show it
  const saved = e.detail?.id ? await _category.$get(e.detail.id) : null;
  if (!saved?.id) return;
  categories = [...categories.filter(c => c.id != saved.id), saved];
  category = saved;
  selectedCategory = saved;
  product.category = saved.id;
  product.subcategory = null;
}

let addUnit = false;
let newUnit = new Unit();
let selectedUnit: any = null; // forces the Select to show a unit added from the modal

function openAddUnit() {
  newUnit = new Unit();
  addUnit = true;
}

async function unitAdded(e: CustomEvent<any>) {
  // rel.save() only returns { id, rev }; _unit.$get() returns { units: [...] }
  const saved = e.detail?.id ? (await _unit.$get(e.detail.id))?.units?.[0] : null;
  if (!saved?.id) return;
  units = [...units.filter(u => u.id != saved.id), saved];
  unit = saved;
  selectedUnit = saved;
  product.unit = saved.id;
}
let symbology = null;
let tax_method = null;
let categories = [];
let form_errors: {};
let attachments = [];
export let params = {};
let old_quantity = null;
let photo_warning = null;
let product = new Product();
let tax_methods = [$_('Inclusive'), $_('Exclusive')];
let types = [$_('Standard'), $_('Combo'), $_('Service')];
let symbologies = ['CODE128', 'CODE39', 'EAN5', 'EAN8', 'EAN13', 'UPC'];

$: {
  if (items && items.length) {
    product.cost = items.reduce((t, i) => t + Number(i.cost) * i.quantity, 0);
    // product.price = items.reduce((t, i) => t + Number(i.price) * i.quantity, 0);
  }
}
onMount(async () => {
  if (!$AppUser.admin && !$AppUser.manager) {
    pop();
  }
  taxes = await _tax.$all();
  units = await _unit.$all();
  categories = await _category.$all();
  if (params.id) {
    product = await _product.$get(params.id);
    old_quantity = product.quantity;
  }
  if (product.type) {
    type = product.type;
    if (product.type == 'Combo' && product.items && product.items.length) {
      items = product.items.map(async i => {
        let p = await _product.$get(i.id);
        return { ...i, code: p.code, name: p.name, cost: p.cost, price: p.code };
      });
      items = await Promise.all(items);
    }
  }
  if (product.symbology) {
    symbology = product.symbology;
  }
  if (product.category) {
    category = { ...product.category };
    product.category = product.category?.id;
  }
  if (product.unit) {
    unit = { ...product.unit };
    product.unit = product.unit?.id;
  }
  if (product.taxes) {
    tax = [...product.taxes];
    product.taxes = product.taxes?.map(t => t.id);
  }
  if (product.tax_method) {
    tax_method = product.tax_method;
    // tax_method = { value: product.tax_method, label: product.tax_method };
  }
  loading = false;
  // searchProducts('test');
});

async function generateCode() {
  product.code =
    Math.random().toString().substr(4, 2) +
    Math.random().toString().substr(4, 2) +
    Math.random().toString().substr(4, 2) +
    Math.random().toString().substr(4, 2);
}

async function updateOrder(event) {
  let new_item = event.detail;
  let i = items.find(si => si.id == new_item.id);
  if (i) {
    i.quantity = i.quantity + 1;
    items = items.map(si => (si.id == i.id ? i : si));
  } else {
    items = [...items, { ...new_item, quantity: 1 }];
  }
  await tick();
  setTimeout(() => {
    document.getElementById('product-search')?.focus();
  }, 100);
}
async function searchProducts(q) {
  return await _product.$searchProducts(q);
  // if (res.length == 1) {
  //   let i = items.find(si => si.id == res[0].id);
  //   if (i) {
  //     i.quantity = i.quantity + 1;
  //     items = items.map(si => (si.id == i.id ? i : si));
  //   } else {
  //     items = [...items, { ...res[0], quantity: 1 }];
  //   }
  //   setTimeout(() => {
  //     item = null;
  //     document.getElementById('search').value = '';
  //   }, 100);
  //   return [];
  // }
  // return res;
}

async function photoChanged(e) {
  photo = e.target.files[0];
  if (photo && (photo.name.endsWith('png') || photo.name.endsWith('jpg') || photo.name.endsWith('jpeg'))) {
    let size = Math.ceil(photo.size / Math.pow(1024, Math.floor(Math.log(photo.size) / Math.log(1024))));
    await tick();
    let photoImg = document.getElementById('photoImg');
    photoImg.src = URL.createObjectURL(photo);
    setTimeout(() => {
      if (size > 100 || photoImg.naturalWidth > 320 || photoImg.naturalHeight > 200) {
        document.getElementById('photo').value = '';
        photo_warning = $_('Maximum photo dimensions are 320px x 200px and size of 100kb');
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }, 250);
  } else {
    setTimeout(() => {
      photo = null;
      document.getElementById('photo').value = '';
      photo_warning = $_('Please select .png or .jpg image file');
    }, 250);
  }
}

async function prepareAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    let ext = file.name.split('.').pop();
    // reader.onload = () => resolve({ ext, type: file.type, data: reader.result });

    reader.onload = function (e) {
      let img = document.getElementById('photoImg');
      var canvas = document.createElement('canvas');
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      var MAX_WIDTH = 300;
      var MAX_HEIGHT = 200;
      var width = img.naturalWidth;
      var height = img.naturalHeight;
      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
      }
      if (height > MAX_HEIGHT) {
        width *= MAX_HEIGHT / height;
        height = MAX_HEIGHT;
      }

      canvas.width = parseInt(width);
      canvas.height = parseInt(height);
      ctx.drawImage(img, 0, 0, width, height);
      let dataurl = canvas.toDataURL(file.type);
      document.getElementById('photoImg').src = dataurl;
      return resolve({ ext, type: file.type, data: dataurl });
    };

    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

async function handleSubmit() {
  // class-validator only validates class instances; stored records are plain objects (see Category/Form)
  form_errors = await validate(Object.assign(new Product(), product)).then(async errors => {
    form_errors = {};
    if (photo) {
      photo_warning = null;
      attachments[0] = await prepareAttachment(photo);
      let photoImg = document.getElementById('photoImg');
      let size = Math.ceil(photo.size / Math.pow(1024, Math.floor(Math.log(photo.size) / Math.log(1024))));
      if (size > 100 || photoImg.naturalWidth > 320 || photoImg.naturalHeight > 200) {
        form_errors['photo'] = $_('Maximum photo dimensions are 320px x 200px and size of 100kb');
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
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
  await notifyUnshownErrors(form_errors);

  if (Object.keys(form_errors).length) {
    document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    return form_errors;
  }

  let exists = await _product.$findByCode(product.code, true);
  if (exists) {
    if (!product.id) {
      form_errors = { code: $_('Code is already exists') };
      document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return form_errors;
    } else {
      let vp = await _product.$get(product.id);
      if (vp.code != product.code) {
        form_errors = { code: $_('Code is already exists') };
        document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return form_errors;
      }
    }
  }

  if (product.type == 'Combo') {
    if (items && items.length) {
      product.items = items.map(i => ({ id: i.id, quantity: i.quantity }));
    } else {
      form_errors = { items: $_('Please add at least one item') };
      document.getElementById('listings').scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      return form_errors;
    }
  }

  if (!Object.keys(form_errors).length) {
    let res;
    // let res = product.id ? await _product.$update(product.id, product, attachments) : await _product.$create(product, attachments);

    if (product.id) {
      res = await _product.$update(product.id, product, attachments);
      if (old_quantity != product.quantity) {
        let change = Number(product.quantity) - Number(old_quantity);
        if (change > 0) {
          product.trail = await product.trail.deposit(change, 'product', product.id, 'Product Updated');
        } else {
          product.trail = await product.trail.withdraw(0 - change, 'product', product.id, 'Product Updated');
        }
      }
    } else {
      res = await _product.$create(product, attachments);
    }
    if (res.id) {
      notifications.success($_('Success!'), $_('Product has been saved.'));
      push('/products');
    } else {
      console.log(res);
      notifications.error($_('Error!'), res.toString());
    }
  }
}
</script>

<svelte:head>
  <title>{params.id ? $_('Edit Product') : $_('Create Product')} - {window.app_title}</title>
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
        {product.id ? $_('Edit Product') : $_('Create Product')}
      </h1>
    </div>
    <a use:link href="/products" class="btn-default order-0 sm:order-1 ltr:sm:ml-3 rtl:sm:mr-3"> {$_('Products')} </a>
  </div>
  <div id="listings" class="flex flex-1 flex-col items-stretch overflow-x-auto pb-4">
    {#if loading}
      <Loading height="h-96" />
    {:else}
      <div class="divide-dark-200 dark:divide-dark-700 divide-y px-6 py-4">
        <div class="divide-dark-200 dark:divide-dark-700 divide-y pb-6">
          <div>
            <p class="mt-1 text-sm">
              {$_(params.id ? 'Please fill the form to update product.' : 'Please fill the form to add new product.')}
            </p>

            <div class="mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-6">
              <div class="col-span-full">
                <label for="photo" class="label mb-4"> {$_('Photo')} </label>
                <div class="mt-1 flex items-center">
                  {#if photo}
                    <span class="flex h-20 w-24 items-center overflow-hidden rounded-md">
                      <img id="photoImg" src="#" alt="product" class="rounded-md" />
                    </span>
                    <!-- <span class="h-20 w-24 rounded-md overflow-hidden flex items-center">
                      <img id="outputImg" src="#" alt="Photo" class="rounded-md" />
                    </span> -->
                  {:else if product.photo}
                    <span class="flex h-20 w-24 items-center overflow-hidden rounded-md">
                      <img src={URL.createObjectURL(product.photo)} alt={product.code} class="rounded-md" />
                    </span>
                  {:else}
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-12l text-dark-300 h-12" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fill-rule="evenodd"
                        d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  {/if}
                  <input accept="image/*" type="file" id="photo" class="hidden" on:change={photoChanged} />
                  <button
                    type="button"
                    on:click={() => document.getElementById('photo').click()}
                    class="dark:bg-dark-700 border-dark-300 text-dark-700 dark:text-dark-300 hover:bg-dark-50 dark:hover:bg-dark-600 focus:ring-primary-500 ml-5 rounded-md border bg-white px-3 py-2 text-sm leading-4 font-medium shadow-xs focus:ring-2 focus:ring-offset-0 focus:outline-hidden dark:border-transparent"
                  >
                    {$_('Select')}
                  </button>
                </div>
                {#if photo_warning}
                  <div class="text-sm text-yellow-500">
                    {photo_warning}
                  </div>
                {/if}
                <FormError errors={form_errors} key="photo" />
              </div>

              <div class="sm:col-span-3">
                <label for="type" class="label"> {$_('Type')} </label>
                <div class="mt-1">
                  <Select id="type" bind:value={product.type} suggestions={types} />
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
                <FormError errors={form_errors} key="code" />
              </div>

              <div class="sm:col-span-3">
                <label for="symbology" class="label"> {$_('Symbology')} </label>
                <div class="mt-1">
                  <Select id="symbology" suggestions={symbologies} bind:value={product.symbology} />
                </div>
                <FormError errors={form_errors} key="symbology" />
              </div>

              {#if product.type == 'Combo'}
                <div
                  transition:fly|global={{ duration: 200, y: -25 }}
                  class="border-dark-200 dark:border-dark-700 rounded-md border p-6 sm:col-span-6"
                >
                  <AutoComplete
                    labelKey="name"
                    id="product-search"
                    hideEmptyState={true}
                    on:select={updateOrder}
                    loadOptions={searchProducts}
                    placeholder={$_('Scan barcode or type to search product')}
                  />
                  <FormError errors={form_errors} key="items" />

                  {#if items && items.length}
                    <div class="mt-6">
                      <ol class="divide-dark-200 dark:divide-dark-700 divide-y">
                        {#each items as item, index}
                          <li transition:fly|global={{ duration: 200, y: -25 }}>
                            <div class="min-w-0 flex-1 px-4 py-3 sm:flex sm:items-center sm:justify-between sm:px-6">
                              <div class="mr-4 -ml-4 flex items-center">
                                <p class="mr-4 -ml-4 w-8 text-right">{index + 1}.</p>
                                <p class="font-medium">{item.name} ({item.code})</p>
                              </div>
                              <p class="-mr-4 ml-1 shrink-0 font-normal">
                                <input
                                  id="quantity"
                                  type="number"
                                  class="input"
                                  name="quantity"
                                  bind:value={item.quantity}
                                  placeholder={$_('Quantity')}
                                  on:change={e => {
                                    if (e.target.value <= 0) {
                                      items = items.filter(i => i.id != item.id);
                                    }
                                  }}
                                />
                              </p>
                            </div>
                          </li>
                        {/each}
                      </ol>
                    </div>
                  {/if}
                </div>
              {/if}

              <div class="sm:col-span-2">
                <label for="cost" class="label"> {$_('Cost')} </label>
                <div class="mt-1">
                  <input
                    id="cost"
                    step="0.01"
                    name="cost"
                    type="number"
                    class="input"
                    bind:value={product.cost}
                    readonly={product.type == 'Combo'}
                  />
                </div>
                <FormError errors={form_errors} key="cost" />
              </div>

              <div class="sm:col-span-2">
                <label for="price" class="label"> {$_('Price')} </label>
                <div class="mt-1">
                  <input step="0.01" id="price" type="number" name="price" class="input" bind:value={product.price} />
                </div>
                <FormError errors={form_errors} key="price" />
              </div>

              <div class="sm:col-span-2">
                <label for="min_price" class="label"> {$_('Min. Price')} </label>
                <div class="mt-1">
                  <input step="0.01" id="min_price" type="number" name="min_price" class="input" bind:value={product.min_price} />
                </div>
                <FormError errors={form_errors} key="min_price" />
              </div>

              {#if product.type != 'Combo'}
                <div class="sm:col-span-3">
                  <label for="quantity" class="label"> {$_('Quantity')} </label>
                  <div class="mt-1">
                    <input step="0.01" id="quantity" type="number" name="quantity" class="input" bind:value={product.quantity} />
                  </div>
                  <FormError errors={form_errors} key="quantity" />
                </div>
              {/if}

              {#if product.type != 'Combo'}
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
              {/if}

              <div class="sm:col-span-3">
                <label for="category" class="label"> {$_('Category')} </label>
                <div class="mt-1 flex">
                  <div class="relative flex grow items-stretch focus-within:z-10">
                    <Select
                      id="category"
                      valueKey="id"
                      labelKey="name"
                      extraClass="input-group"
                      suggestions={categories}
                      bind:value={product.category}
                      updateCurrent={selectedCategory}
                      on:update={e => {
                        category = e.detail;
                        product.subcategory = null;
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    title={$_('Add Category')}
                    on:click={openAddCategory}
                    class="border-dark-200 dark:border-dark-700 dark:bg-dark-700 text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 focus:ring-primary-300 relative -ml-px inline-flex items-center justify-center border bg-white px-2.5 focus:z-10 focus:ring-2 focus:ring-offset-0 focus:outline-hidden ltr:rounded-r-md rtl:rounded-l-md"
                  >
                    <span class="sr-only">{$_('Add Category')}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path
                        fill-rule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </button>
                </div>
                <FormError errors={form_errors} key="category" />
              </div>
              {#if category?.subcategories && category.subcategories.length}
                <div class="sm:col-span-3" transition:fly|global={{ duration: 100, x: -25 }}>
                  <label for="category" class="label"> {$_('Subcategory')} </label>
                  <div class="mt-1">
                    <Select
                      valueKey="code"
                      labelKey="name"
                      id="subcategory"
                      bind:value={product.subcategory}
                      suggestions={category.subcategories}
                    />
                  </div>
                  <FormError errors={form_errors} key="subcategory" />
                </div>
              {/if}

              <div class="sm:col-span-3">
                <label for="unit" class="label"> {$_('Unit')} </label>
                <div class="mt-1 flex">
                  <div class="relative flex grow items-stretch focus-within:z-10">
                    <Select
                      id="unit"
                      valueKey="id"
                      labelKey="name"
                      extraClass="input-group"
                      suggestions={units}
                      bind:value={product.unit}
                      updateCurrent={selectedUnit}
                    />
                  </div>
                  <button
                    type="button"
                    title={$_('Add Unit')}
                    on:click={openAddUnit}
                    class="border-dark-200 dark:border-dark-700 dark:bg-dark-700 text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 focus:ring-primary-300 relative -ml-px inline-flex items-center justify-center border bg-white px-2.5 focus:z-10 focus:ring-2 focus:ring-offset-0 focus:outline-hidden ltr:rounded-r-md rtl:rounded-l-md"
                  >
                    <span class="sr-only">{$_('Add Unit')}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path
                        fill-rule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </button>
                </div>
                <FormError errors={form_errors} key="unit" />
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
      </div>
    {/if}
  </div>
  {#if !loading}
    <div class="border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 w-full self-end border-t px-6 pt-2 pb-2.5">
      <div class="flex justify-end">
        <a use:link href="/products" class="btn-secondary"> {$_('Cancel')} </a>
        <button type="submit" class="btn-default ltr:ml-3 rtl:mr-3"> {$_('Save')} </button>
      </div>
    </div>
  {/if}
</form>

{#if addCategory}
  <Modal on:close={() => (addCategory = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <CategoryForm category={newCategory} on:done={categoryAdded} on:close={() => (addCategory = false)} />
  </Modal>
{/if}

{#if addUnit}
  <Modal on:close={() => (addUnit = false)} maxWidth="max-w-2xl" closeable={false} backdrop={false}>
    <UnitForm unit={newUnit} on:done={unitAdded} on:close={() => (addUnit = false)} />
  </Modal>
{/if}
