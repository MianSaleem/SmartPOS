import dayjs from 'dayjs';
import { ulid } from 'ulid';

import { updateProductsTrail } from '@helpers/helpers';
import { calculateOrder, syncProductQuantity } from '@helpers/Order';
import { Payment } from '@models/Payment';
import { Product } from '@models/Product';
import { Purchase } from '@models/Purchase';
import { PurchaseItem } from '@models/PurchaseItem';
import { Sale } from '@models/Sale';
import { SaleItem } from '@models/SaleItem';
import { _app_settings, _settings, get } from '@stores/AppData';
import { _category } from '@stores/Category';
import { _customer } from '@stores/Customer';
import { _expense } from '@stores/Expense';
import { _payment } from '@stores/Payment';
import { _product } from '@stores/Product';
import { _purchase } from '@stores/Purchase';
import { _sale } from '@stores/Sale';
import { _db, _rdb } from '@stores/Setup';
import { _supplier } from '@stores/Supplier';
import { _tax } from '@stores/Tax';
import { _unit } from '@stores/Unit';

/**
 * Sample records for trying the app: a small café & mini-mart with ~30 days of history.
 * Records are saved through the same store calls and helpers the app's forms use, so
 * stock quantities, product trails, customer/supplier balances and payments all stay consistent.
 */

// The first demo product's code, used to tell whether the demo data was already loaded.
export const DEMO_MARKER_CODE = 'HD001';

// Set as the default category once the demo data is loaded.
const DEFAULT_CATEGORY_CODE = 'BEV';

const TAXES = [
  { name: 'VAT 5%', code: 'VAT5', rate: 5, type: 'percentage', state: false, same: false, compound: false },
  { name: 'Sales Tax 8%', code: 'ST8', rate: 8, type: 'percentage', state: false, same: false, compound: false },
];

const UNITS = [
  { name: 'Bottle', code: 'btl', active: true, subunits: [] },
  { name: 'Pack', code: 'pk', active: true, subunits: [] },
  { name: 'Kilogram', code: 'kg', active: true, subunits: [] },
];

const CATEGORIES = [
  {
    name: 'Beverages',
    code: 'BEV',
    subcategories: [
      { name: 'Hot Drinks', code: 'BEV01' },
      { name: 'Cold Drinks', code: 'BEV02' },
    ],
  },
  {
    name: 'Bakery',
    code: 'BAK',
    subcategories: [
      { name: 'Breads', code: 'BAK01' },
      { name: 'Pastries', code: 'BAK02' },
    ],
  },
  { name: 'Snacks', code: 'SNK', subcategories: [] },
  { name: 'Grocery', code: 'GRC', subcategories: [] },
  { name: 'Household', code: 'HHD', subcategories: [] },
];

// [code, name, category, subcategory, unit (null = Piece), cost, price, quantity, alert_quantity, tax, tax_method]
type ProductRow = [string, string, string, string | null, string | null, number, number, number, number, string | null, string];
const PRODUCTS: ProductRow[] = [
  [DEMO_MARKER_CODE, 'Espresso', 'BEV', 'BEV01', null, 0.6, 2.5, 200, 20, 'VAT5', 'Inclusive'],
  ['HD002', 'Cappuccino', 'BEV', 'BEV01', null, 0.9, 3.5, 200, 20, 'VAT5', 'Inclusive'],
  ['HD003', 'Caffe Latte', 'BEV', 'BEV01', null, 1.0, 3.8, 200, 20, 'VAT5', 'Inclusive'],
  ['HD004', 'English Breakfast Tea', 'BEV', 'BEV01', null, 0.3, 2.2, 150, 15, 'VAT5', 'Inclusive'],
  ['HD005', 'Hot Chocolate', 'BEV', 'BEV01', null, 0.8, 3.2, 120, 15, 'VAT5', 'Inclusive'],
  ['CD001', 'Iced Americano', 'BEV', 'BEV02', null, 0.7, 3.0, 120, 15, 'VAT5', 'Inclusive'],
  ['CD002', 'Fresh Orange Juice', 'BEV', 'BEV02', 'btl', 1.2, 3.9, 60, 10, 'VAT5', 'Inclusive'],
  ['CD003', 'Sparkling Water 500ml', 'BEV', 'BEV02', 'btl', 0.4, 1.5, 96, 24, 'VAT5', 'Inclusive'],
  ['CD004', 'Cola 330ml', 'BEV', 'BEV02', 'btl', 0.5, 1.8, 96, 24, 'VAT5', 'Inclusive'],
  ['BK001', 'Sourdough Loaf', 'BAK', 'BAK01', null, 1.8, 4.9, 25, 6, null, 'Exclusive'],
  ['BK002', 'Whole Wheat Bread', 'BAK', 'BAK01', null, 1.2, 3.4, 30, 6, null, 'Exclusive'],
  ['BK003', 'Butter Croissant', 'BAK', 'BAK02', null, 0.7, 2.6, 60, 12, 'VAT5', 'Inclusive'],
  ['BK004', 'Blueberry Muffin', 'BAK', 'BAK02', null, 0.8, 2.9, 48, 12, 'VAT5', 'Inclusive'],
  ['BK005', 'Cinnamon Roll', 'BAK', 'BAK02', null, 0.9, 3.1, 8, 10, 'VAT5', 'Inclusive'],
  ['SN001', 'Sea Salt Potato Chips', 'SNK', null, 'pk', 0.6, 1.9, 80, 15, 'ST8', 'Exclusive'],
  ['SN002', 'Dark Chocolate Bar', 'SNK', null, null, 0.9, 2.5, 70, 15, 'ST8', 'Exclusive'],
  ['SN003', 'Granola Bar', 'SNK', null, null, 0.5, 1.6, 6, 10, 'ST8', 'Exclusive'],
  ['SN004', 'Mixed Nuts 200g', 'SNK', null, 'pk', 2.1, 4.5, 40, 8, 'ST8', 'Exclusive'],
  ['GR001', 'Arabica Coffee Beans', 'GRC', null, 'kg', 14.0, 24.0, 20, 5, null, 'Exclusive'],
  ['GR002', 'Whole Milk 1L', 'GRC', null, 'btl', 0.9, 1.6, 48, 12, null, 'Exclusive'],
  ['GR003', 'Free Range Eggs (12)', 'GRC', null, 'pk', 2.4, 3.9, 30, 6, null, 'Exclusive'],
  ['GR004', 'Wildflower Honey 500g', 'GRC', null, 'btl', 4.5, 8.5, 18, 4, null, 'Exclusive'],
  ['HH001', 'Paper Napkins (100)', 'HHD', null, 'pk', 1.0, 2.4, 40, 8, 'ST8', 'Exclusive'],
  ['HH002', 'Dish Soap 750ml', 'HHD', null, 'btl', 1.3, 3.2, 3, 5, 'ST8', 'Exclusive'],
];

// [name, company, phone, email, address, state code, state name, due_limit]
const CUSTOMERS: [string, string | null, string, string, string, string, string, number][] = [
  ['Olivia Bennett', null, '+14155550142', 'olivia.bennett@example.com', '214 Market St, San Francisco 94103', 'CA', 'California', 500],
  [
    'Liam Carter',
    'Carter Design Studio',
    '+12125550187',
    'liam@carterdesign.example.com',
    '88 Hudson St, New York 10013',
    'NY',
    'New York',
    1500,
  ],
  ['Sophia Nguyen', null, '+15125550119', 'sophia.nguyen@example.com', '1701 Lavaca St, Austin 78701', 'TX', 'Texas', 500],
  [
    'Noah Patel',
    'Patel & Co. Accountants',
    '+13125550163',
    'noah@patelco.example.com',
    '330 N Wabash Ave, Chicago 60611',
    'IL',
    'Illinois',
    2000,
  ],
  ['Emma Rossi', null, '+12065550134', 'emma.rossi@example.com', '1200 Pine St, Seattle 98101', 'WA', 'Washington', 500],
  [
    'Lucas Kim',
    'Brightside Coworking',
    '+16175550176',
    'lucas@brightside.example.com',
    '50 Milk St, Boston 02109',
    'MA',
    'Massachusetts',
    2500,
  ],
];

// [name, company, phone, email, address, state code, state name]
const SUPPLIERS: [string, string, string, string, string, string, string][] = [
  [
    'Daniel Brooks',
    'Mountain Peak Coffee Roasters',
    '+13035550110',
    'orders@mountainpeak.example.com',
    '1550 Wewatta St, Denver 80202',
    'CO',
    'Colorado',
  ],
  [
    'Grace Miller',
    'Golden Crust Bakery Supply',
    '+15035550128',
    'sales@goldencrust.example.com',
    '900 SW 5th Ave, Portland 97204',
    'OR',
    'Oregon',
  ],
  [
    'Henry Wilson',
    'FreshWay Wholesale Foods',
    '+14045550191',
    'accounts@freshway.example.com',
    '191 Peachtree St, Atlanta 30303',
    'GA',
    'Georgia',
  ],
  [
    'Ava Thompson',
    'CleanHome Distributors',
    '+16025550153',
    'ava@cleanhome.example.com',
    '2 N Central Ave, Phoenix 85004',
    'AZ',
    'Arizona',
  ],
];

// [days ago, supplier index, [[product code, quantity]], paid ratio]
const PURCHASES: [number, number, [string, number][], number][] = [
  [
    28,
    0,
    [
      ['GR001', 10],
      ['HD001', 100],
      ['HD002', 100],
      ['HD003', 100],
    ],
    1,
  ],
  [
    24,
    2,
    [
      ['GR002', 48],
      ['GR003', 24],
      ['CD002', 36],
      ['CD003', 48],
      ['CD004', 48],
    ],
    1,
  ],
  [
    17,
    1,
    [
      ['BK001', 30],
      ['BK002', 30],
      ['BK003', 60],
      ['BK004', 48],
    ],
    0.5,
  ],
  [
    9,
    3,
    [
      ['HH001', 30],
      ['SN001', 48],
      ['SN002', 36],
      ['SN004', 24],
    ],
    0,
  ],
  [
    4,
    0,
    [
      ['GR001', 6],
      ['HD004', 60],
      ['HD005', 60],
    ],
    1,
  ],
];

// [days ago, description, amount]
const EXPENSES: [number, string, number][] = [
  [29, 'Shop rent for the month', 1200],
  [21, 'Electricity bill', 186.4],
  [14, 'Internet and phone', 74.99],
  [6, 'Espresso machine service', 135],
  [2, 'Cleaning supplies', 42.5],
];

const DAYS = 30;

// Small seeded random generator so every demo load looks the same.
function seededRandom(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 150x150 product photos named by product code, bundled as data URLs and loaded only when needed.
const PHOTOS = import.meta.glob('../assets/demo-products/*.png', { query: '?inline', import: 'default' }) as Record<
  string,
  () => Promise<string>
>;

async function demoPhoto(code: string): Promise<any[]> {
  const load = PHOTOS[`../assets/demo-products/${code}.png`];
  return load ? [{ data: await load(), type: 'image/png' }] : [];
}

export async function isDemoDataLoaded() {
  return !!(await _product.$findByCode(DEMO_MARKER_CODE));
}

/**
 * Adds the photos to demo products that don't have one yet (for demo data loaded before photos
 * existed, or whose photo was removed). Returns how many products got a photo.
 */
export async function addDemoPhotos() {
  let added = 0;
  for (const [code] of PRODUCTS) {
    const found = await _product.$findByCode(code, true);
    if (!found) continue;
    const product = await _product.$get(found.id);
    if (product.photo) continue;
    const photo = await demoPhoto(code);
    if (photo.length) {
      await _product.$update(product.id, product, photo);
      added++;
    }
  }
  return added;
}

/**
 * Adds the demo records to the current database. `user` is the logged-in user who will own the
 * sales, purchases, payments and expenses. `progress` receives a 0-100 percentage.
 */
export async function loadDemoData(user: any, progress: (percent: number) => void = () => {}) {
  const random = seededRandom(20260401);
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const settings = get(_app_settings);
  const date = (daysAgo: number) => dayjs().subtract(daysAgo, 'day').format('YYYY-MM-DD');
  const userId = user?.id || user;

  // Taxes, units and categories
  for (const tax of TAXES) {
    await _tax.$create({ ...tax });
  }
  const taxes: any[] = (await _tax.$all()).filter((t: any) => TAXES.some(dt => dt.code == t.code));
  for (const unit of UNITS) {
    await _unit.$create({ ...unit });
  }
  const units: any[] = await _unit.$all();
  for (const category of CATEGORIES) {
    await _category.$create({ ...category, active: true });
  }
  const categories: any[] = await _category.$all();
  progress(5);

  // Products
  const pieceUnit = units.find(u => u.code == 'pc') || units.find(u => u.name == 'Piece');
  let done = 0;
  for (const [code, name, catCode, subCode, unitCode, cost, price, quantity, alert_quantity, taxCode, tax_method] of PRODUCTS) {
    const category = categories.find(c => c.code == catCode);
    const unit = unitCode ? units.find(u => u.code == unitCode) : pieceUnit;
    const tax = taxCode ? taxes.find(t => t.code == taxCode) : null;
    const product: any = new Product();
    Object.assign(product, {
      code,
      name,
      cost,
      price,
      quantity,
      alert_quantity,
      tax_method,
      details: '',
      category: category?.id,
      subcategory: subCode ? category?.subcategories?.find((s: any) => s.code == subCode) || null : null,
      unit: unit?.id || null,
      taxes: tax ? [tax.id] : [],
    });
    delete product.id;
    delete product.rev;
    delete product.trail;
    await _product.$create(product, await demoPhoto(code));
    progress(5 + Math.round((++done / PRODUCTS.length) * 15));
  }

  // Customers and suppliers
  const customers: { id: string; due_limit: number; balance: number }[] = [];
  for (const [name, company, phone, email, address, state, state_name, due_limit] of CUSTOMERS) {
    const res = await _customer.$create({
      name,
      company,
      phone,
      email,
      address,
      state,
      state_name,
      country: 'US',
      country_name: 'United States',
      due_limit,
      balance: 0,
    });
    customers.push({ id: res.id, due_limit, balance: 0 });
  }
  const suppliers: string[] = [];
  for (const [name, company, phone, email, address, state, state_name] of SUPPLIERS) {
    const res = await _supplier.$create({
      name,
      company,
      phone,
      email,
      address,
      state,
      state_name,
      country: 'US',
      country_name: 'United States',
      balance: 0,
    });
    suppliers.push(res.id);
  }
  progress(25);

  // Build a day-by-day timeline so records are saved in date order.
  const events: { daysAgo: number; run: () => Promise<void> }[] = [];
  for (const purchase of PURCHASES) {
    events.push({ daysAgo: purchase[0], run: () => addPurchase(purchase) });
  }
  for (const expense of EXPENSES) {
    events.push({ daysAgo: expense[0], run: () => addExpense(expense) });
  }
  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo--) {
    const count = int(1, 3);
    for (let s = 0; s < count; s++) {
      events.push({ daysAgo, run: () => addSale(daysAgo) });
    }
  }
  // Stable sort: oldest first, purchases/expenses before that day's sales.
  events.sort((a, b) => b.daysAgo - a.daysAgo);

  const total = events.length;
  done = 0;
  for (const event of events) {
    await event.run();
    progress(25 + Math.round((++done / total) * 75));
  }

  // Make Beverages the default category. The settings doc is edited directly so the logo and header
  // image attachments are left as they are.
  const beverages = categories.find(c => c.code == DEFAULT_CATEGORY_CODE);
  if (beverages) {
    const doc: any = await _db.get(_rdb.rel.makeDocID({ type: 'setting', id: 'app_settings' }));
    doc.data = { ...doc.data, default_category: beverages.id, updated_at: new Date().toISOString() };
    await _db.put(doc);
    await _settings.$get();
  }

  async function itemFromProduct(code: string, quantity: number) {
    const product = await _product.$findByCode(code, true);
    const full = await _product.$get(product.id);
    const all_taxes: any[] = (full.taxes || []).filter((t: any) => t);
    return {
      ...full,
      photo: null,
      quantity,
      available: full.quantity,
      all_taxes,
      taxes: all_taxes.map(t => t.id),
    };
  }

  async function addPurchase([daysAgo, supplierIndex, lines, paidRatio]: (typeof PURCHASES)[number]) {
    let purchase: any = new Purchase();
    purchase.date = date(daysAgo);
    purchase.reference = ulid();
    purchase.supplier = suppliers[supplierIndex];
    purchase.user = userId;
    purchase.paid = 0;
    purchase.note = 'Demo purchase';
    for (const [code, quantity] of lines) {
      purchase.items.push(await itemFromProduct(code, quantity));
    }
    purchase = calculateOrder(purchase, taxes, [], 'purchase');
    purchase.items = purchase.items.map((i: any) => {
      const item: any = new PurchaseItem();
      Object.assign(item, {
        product: i.id,
        code: i.code,
        name: i.name,
        cost: i.cost,
        price: i.price,
        taxes: i.taxes,
        all_taxes: i.all_taxes,
        total: i.total,
        quantity: i.quantity,
        tax_amount: i.tax_amount,
        tax_method: i.tax_method,
        discount_amount: i.discount_amount,
        unit: i.unit,
        unit_name: null,
      });
      item.base_quantity = i.base_quantity;
      return item;
    });
    delete purchase.id;
    delete purchase.rev;

    const res = await _purchase.$create(purchase);
    await syncProductQuantity(purchase, 'purchase');
    await _supplier.$updateBalance(purchase.supplier, purchase.grand_total, false, 'purchase', res.id, 'Purchase Saved');
    await updateProductsTrail(purchase.items, 'deposit', 'purchase', res.id, 'Purchase Saved');

    const amount = Math.round(purchase.grand_total * paidRatio * 100) / 100;
    if (amount > 0) {
      const payment: any = new Payment();
      Object.assign(payment, {
        date: purchase.date,
        reference: ulid(),
        amount,
        user: userId,
        type: 'Supplier',
        supplier: purchase.supplier,
        purchase: res.id,
        method: paidRatio == 1 ? 'Cheque' : 'Cash',
      });
      delete payment.id;
      delete payment.rev;
      const pres = await _payment.$create(payment);
      await _purchase.$updatePaid(res.id, amount);
      await _supplier.$updateBalance(payment.supplier, amount, true, 'payment', pres.id, 'Payment Saved');
    }
  }

  async function addExpense([daysAgo, note, amount]: (typeof EXPENSES)[number]) {
    await _expense.$create({
      date: date(daysAgo),
      reference: ulid(),
      amount,
      user: userId,
      note,
      net_amount: amount,
      tax_amount: 0,
      total: amount,
      taxes: [],
      tax_method: 'Inclusive',
    });
  }

  async function addSale(daysAgo: number) {
    // About a quarter of sales go to named customers, the rest to the walk-in customer.
    const named = random() < 0.25 ? pick(customers) : null;
    const customerId = named?.id || settings.default_customer;

    let sale: any = new Sale();
    sale.date = date(daysAgo);
    sale.reference = ulid();
    sale.customer = customerId;
    sale.user = userId;
    sale.paid = 0;
    sale.status = 'Completed';

    const codes = new Set<string>();
    const lines = int(1, 4);
    while (codes.size < lines) {
      codes.add(pick(PRODUCTS)[0]);
    }
    for (const code of codes) {
      const qty = code == 'GR001' ? 1 : int(1, 3);
      sale.items.push(await itemFromProduct(code, qty));
    }
    if (random() < 0.1) {
      sale.discount = '10%';
    }
    sale = calculateOrder(sale, taxes, [], 'sale');
    sale.items = sale.items.map((i: any) => {
      const item: any = new SaleItem();
      Object.assign(item, {
        type: i.type,
        product: i.id,
        code: i.code,
        name: i.name,
        cost: i.cost,
        price: i.price,
        min_price: i.min_price,
        taxes: i.taxes,
        all_taxes: i.all_taxes,
        total: i.total,
        quantity: i.quantity,
        discount: i.discount,
        tax_amount: i.tax_amount,
        tax_method: i.tax_method,
        discount_amount: i.discount_amount,
        unit: i.unit,
        unit_name: null,
      });
      item.base_quantity = i.base_quantity;
      return item;
    });
    delete sale.id;
    delete sale.rev;

    const due = Number(sale.grand_total) + Number(sale.rounding || 0);
    const res = await _sale.$create(sale);
    await syncProductQuantity(sale);
    await _customer.$updateBalance(customerId, due, false, 'sale', res.id, 'Sale Saved');
    await updateProductsTrail(sale.items, 'withdraw', 'sale', res.id, 'Sale Saved');

    // Walk-in sales are paid in full; named customers sometimes pay part or keep it on account.
    let amount = due;
    if (named) {
      const room = named.due_limit * 0.6 - named.balance;
      const roll = random();
      if (roll < 0.3 && room > due) {
        amount = 0;
      } else if (roll < 0.55 && room > due / 2) {
        amount = Math.round((due / 2) * 100) / 100;
      }
      named.balance += due - amount;
    }

    if (amount > 0) {
      const methods: string[] = (settings.payment_methods || []).filter((m: string) => m);
      const payment: any = new Payment();
      Object.assign(payment, {
        date: sale.date,
        reference: ulid(),
        amount,
        user: userId,
        type: 'Customer',
        customer: customerId,
        sale: res.id,
        method: random() < 0.8 ? methods[0] || 'Cash' : pick(methods.length ? methods : ['Cash']),
      });
      delete payment.id;
      delete payment.rev;
      const pres = await _payment.$create(payment);
      await _customer.$updateBalance(customerId, amount, true, 'payment', pres.id, 'Payment Saved');
      await _sale.$updatePaid(res.id, amount);
    }
  }
}
