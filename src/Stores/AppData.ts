// import { ulid } from 'ulid';
import sha1 from 'crypto-js/sha1';
import dayjs from 'dayjs';
import { get, writable } from 'svelte/store';
import { _db, _rdb } from './Setup';

export { get };
export const _sync_status = writable('');
export const _app_settings = writable(JSON.parse(localStorage.getItem('app_settings')));

export const _settings = {
  $get: async function () {
    let { settings } = await _rdb.rel.find('setting', 'app_settings');

    if (settings.length) {
      try {
        settings[0].logo = await _rdb.rel.getAttachment('setting', 'app_settings', 'logo');
      } catch (error) {
        settings[0].logo = null;
      }
      try {
        settings[0].header_image = await _rdb.rel.getAttachment('setting', 'app_settings', 'header_image');
      } catch (error) {
        settings[0].header_image = null;
      }
      localStorage.setItem('app_settings', JSON.stringify(settings[0]));
      _app_settings.update(() => settings[0]);
      return settings[0];
    }
  },

  $removeAttachment: async function (name) {
    let settings = await this.$get();
    return await _rdb.rel.removeAttachment('setting', settings, name);
  },

  $update: async function (settings, attachments = []) {
    delete settings.logo;
    if (settings.pin_code && settings.pin_code.toString().length > 3 && settings.pin_code.toString().length < 7) {
      settings.pin_code = sha1(settings.pin_code).toString();
    } else {
      let o = JSON.parse(localStorage.getItem('app_settings'));
      if (o && o.pin_code) {
        settings.pin_code = o.pin_code;
      }
    }

    settings.updated_at = new Date().toISOString();
    let result = await _rdb.rel.save('setting', settings);
    if (result.id) {
      settings = await this.$get();
      if (attachments.length) {
        if (attachments[0]) {
          await _rdb.rel.putAttachment('setting', settings, 'logo', attachments[0].data.split('base64,').pop(), attachments[0].type);
          settings.logo = _rdb.rel.getAttachment('setting', 'app_settings', 'logo');
        }
        if (attachments[1]) {
          await _rdb.rel.putAttachment(
            'setting',
            settings,
            'header_image',
            attachments[1].data.split('base64,').pop(),
            attachments[1].type
          );
          settings.header_image = _rdb.rel.getAttachment('setting', 'app_settings', 'header_image');
        }
      }
      localStorage.setItem('app_settings', JSON.stringify(settings));
      _app_settings.update(() => settings);
      return settings;
    }
    return result;
  },
};

export const weekData = {
  $get: async function (dates, user = null) {
    let data = { sales: { count: 0, amount: 0 }, expenses: { count: 0, amount: 0 }, purchases: { count: 0, amount: 0 } };
    await _db.query(function (doc, emit) {
      if (
        (doc.data.table === 'sales' || doc.data.table === 'purchases' || doc.data.table === 'expenses') &&
        dayjs(doc.data.date).isBefore(dates.end_date) &&
        dayjs(doc.data.date).isAfter(dates.start_date)
      ) {
        if (user.admin || user.id == doc.data.user) {
          data[doc.data.table].count++;
          data[doc.data.table].amount += doc.data.table === 'expenses' ? Number(doc.data.amount) : Number(doc.data.grand_total);
          // emit(doc);
        }
      }
    });
    return data;
  },
};

// The records every installation starts with: Walk-in Customer, General category and Piece unit.
const _create_default_records = async () => {
  let customer = {
    id: '01FK69WY2AQSK2PZTEY5CYXN1A',
    name: 'Walk-in Customer',
    company: null,
    phone: '91999999999',
    email: null,
    created_at: '2022-04-01T00:00:00.000Z',
    updated_at: '2022-04-01T00:00:00.000Z',
    table: 'customers',
    state: 'DL',
    country: 'IN',
    state_name: 'Delhi',
    country_name: 'India',
    balance: 0,
    account: { id: '01H1RFZ7F60C1R6SVHJVXZZFMA', balance: 0 },
  };
  let category = {
    id: '01FK3RFNAPGDR8CX9R4AKGQ4N0',
    name: 'General',
    code: null,
    active: false,
    subcategories: [],
    created_at: '2022-04-01T00:00:00.000Z',
    updated_at: '2022-04-01T00:00:00.000Z',
    table: 'categories',
    products: [],
  };
  let cust = await _rdb.rel.save('customer', customer);
  let cate = await _rdb.rel.save('category', category);

  let unit = {
    id: '01G45HCEKWG0WNGT59JNBEKS5Z',
    name: 'Piece',
    code: 'pc',
    subunits: [],
    created_at: '2022-04-01T00:00:00.000Z',
    updated_at: '2022-04-01T00:00:00.000Z',
    table: 'units',
  };
  await _rdb.rel.save('unit', unit);
  return { cust, cate };
};

export const _set_initial_data = async () => {
  const { cust, cate } = await _create_default_records();

  let settings = {
    id: 'app_settings',
    company: 'Company',
    company_no: '123456U',
    email: 'comapny@domain.com',
    phone: '+91999999999',
    address: 'Unit # 1, ABC Building, \nXYZ Street,',
    default_category: cate.id,
    default_customer: cust.id,
    default_order_tax: null,
    rounding: '0.05',
    overselling: true,
    payment_methods: ['Cash', 'Cheque', 'Other'],
    pin_code: null,
    pos_item_grid: 'Both',
    after_sale_page: 'Receipt',
    rows_per_page: '20',
    auto_print: false,
    date_format: 'en-UK',
    barcode_type: 'Weight',
    barcode_chars: null,
    barcode_item_length: null,
    barcode_price_start: null,
    barcode_price_length: null,
    barcode_price_divide_by: null,
    barcode_weight_start: null,
    barcode_weight_length: null,
    barcode_weight_divide_by: null,
    currency_code: null,
    currency_display: 'symbol',
    number_format: 'en-US',
    decimal_points: '2',
    quantity_decimal_points: '2',
    notifications: false,
    shortcuts: false,
    reference_format: 'ulid',
    reference_random_digits: '6',
    state: 'DL',
    country: 'IN',
    created_at: '2022-04-01T00:00:00.000Z',
    updated_at: '2022-04-01T00:00:00.000Z',
    receipt_footer: 'Receipt Footer',
    receipt_header: 'Receipt Header',
  };
  let res = await _settings.$update(settings);
  return res;
};

// Record types kept by _reset_data. Everything else (products, sales, customers, ...) is deleted.
const KEPT_TYPES = ['user', 'group', 'setting', 'printer'];

/**
 * Deletes all business data but keeps users, user groups, settings and printers, then re-creates the
 * default customer, category and unit. Records are deleted (not the database destroyed) so the
 * deletions also reach a synced CouchDB. Returns the number of deleted records.
 */
export const _reset_data = async () => {
  const { rows } = await _db.allDocs();
  const kept = (id: string) => id.startsWith('_design/') || KEPT_TYPES.some(type => id.startsWith(type + '_'));
  const docs = rows.filter((r: any) => !kept(r.id)).map((r: any) => ({ _id: r.id, _rev: r.value.rev, _deleted: true }));

  for (let i = 0; i < docs.length; i += 250) {
    const results = await _db.bulkDocs(docs.slice(i, i + 250));
    const failed = results.find((r: any) => r.error);
    if (failed) {
      throw new Error(failed.message || failed.reason || 'Unable to delete ' + failed.id);
    }
  }

  const { cust, cate } = await _create_default_records();

  // Point the settings at the re-created defaults; the order tax no longer exists. The settings doc is
  // edited directly so the logo and header image attachments are left as they are.
  const settingsRow = rows.find((r: any) => r.id.startsWith('setting_'));
  if (settingsRow) {
    const doc = await _db.get(settingsRow.id);
    doc.data = {
      ...doc.data,
      default_customer: cust.id,
      default_category: cate.id,
      default_order_tax: null,
      updated_at: new Date().toISOString(),
    };
    await _db.put(doc);
    await _settings.$get();
  }

  _db.compact().catch(() => {});
  return docs.length;
};
