import { ulid } from 'ulid';
import { _db, _rdb } from './Setup';
import { get, _app_settings } from './AppData';
// import { escapeRegExp } from 'lodash/escapeRegExp';
import { info, error } from '@tauri-apps/plugin-log';
import { Account } from '@models/AccountTransaction';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _customer = {
  $all: async function () {
    let result = await _rdb.rel.find('customer');
    return result.customers;
  },

  $create: async function (data: any) {
    const customer = {
      ...data,
      id: ulid(),
      table: 'customers',
      account: data.account || new Account(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return await _rdb.rel.save('customer', customer);
  },

  $delete: async function (customer: any) {
    let data = await _db.find({
      limit: 1,
      selector: { 'data.customer': customer.id },
    });

    if (data.docs.length) {
      return 'Customer has attachments, unable to delete.';
    }

    await customer.account.destroy();
    return _rdb.rel.del('customer', customer);
  },

  $get: async function (id: any) {
    let result = await _rdb.rel.find('customer', id);
    result.customers = result.customers.map(customer => {
      customer.account = new Account(customer.account);
      return customer;
    });
    return result.customers.length == 1 ? result.customers[0] : result.customers;
  },

  $getOverdue: async function (total = false) {
    // var get_overdue_customers = {
    //   _id: '_design/get_overdue_customers',
    //   views: {
    //     get_overdue_customers: {
    //       map: function mapFun(doc) {
    //         if (doc.data.table == 'customers' && (doc.data.balance / doc.data.due_limit) * 100 >= 80) {
    //           emit(doc.data.name);
    //         }
    //       }.toString(),
    //     },
    //   },
    // };

    // try {
    //   await _db.put(get_overdue_customers);
    // } catch (err) {
    //   if (err.name !== 'conflict') {
    //     throw err;
    //   }
    // }
    // let data = await _db.query('get_overdue_customers', { include_docs: true });

    let data = await _db.query(
      function (doc, emit) {
        if (doc.data.table == 'customers' && (doc.data.balance / doc.data.due_limit) * 100 >= 80) {
          emit(doc.data.name);
        }
      },
      { include_docs: true }
      // { include_docs: !total, startkey: 'customer', endkey: 'customer\ufff0' }
    );

    if (total) {
      return data.total_rows;
    }

    data.rows = data.rows.map(r => r.doc);
    let rows = await _db.rel.parseRelDocs('customer', data.rows);
    return { total_rows: data.total_rows, offset: data.offset, rows: rows.customers };
  },

  $findByPhone: async function (phone, include_docs = false) {
    return await _db
      .createIndex({ index: { fields: ['data.phone'] } })
      .then(async res => {
        let customers = await _db.find({ include_docs, use_index: [res.id], selector: { 'data.phone': phone } });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('customer', customers.docs);
          if (data.customers.length && data.customers[0]?.account) {
            data.customers[0].account = new Account(data.customers[0].account);
          }
          return data.customers[0];
        }
        return !!customers.docs.length;
      })
      .catch(err => error(err));
  },

  $list: async function (page = 1) {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10) + 1;

    let opts = { limit, startkey: null };
    const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    if (page > 1 && page > previous_page) {
      opts.startkey = next_page_start_key;
    } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
      opts.startkey = previous_page_start_keys[page];
    }
    // const rows = await _rdb.rel.find('customer', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('customer', opts); // without skip
    const total = await _db.allDocs({ startkey: 'customer', endkey: 'customer\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'customers' ? emit('customers') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_customer = rows.customers.pop();
      next_page_start_key = next_customer.id;
      next_customer = null;
    }
    previous_page = page;
    return {
      total_db_rows: total.total_rows,
      total_rows: total.rows.length,
      offset: skip,
      rows: rows.customers.map(customer => {
        customer.account = new Account(customer.account);
        return customer;
      }),
    };
  },

  $report: async function (page = 1, form = null) {
    let records = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { records: [], customers: [] };
    const limit = Number(settings.rows_per_page || 10);

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
        ? { $gte: form.start_date }
        : form.end_date
        ? { $lte: form.end_date }
        : { $exists: true };
    selector['data.customer'] = form.customer || { $exists: true };

    const skip = Math.floor(page * limit) - limit;
    await _db.createIndex({ index: { fields: ['data.date', 'data.customer'] } }).then(async res => {
      records = await _db.find({
        skip,
        limit,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
      });
    });

    rows.records = records.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.records && rows.records.length) {
      const customers = await _rdb.rel.find(
        'customer',
        rows.records.map(s => s.customer)
      );
      rows.customers = customers.customers;
    }

    total = await _db.query(
      function (doc, emit) {
        if (
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.customer || doc.data.customer == form.customer)
        ) {
          emit(doc.data.reference);
        }
      },
      { include_docs: false }
    );

    return {
      total_rows: total.total_rows,
      offset: skip,
      rows: rows.records.map(p => {
        p.customer = rows.customers.find(u => u.id == p.customer);
        return p;
      }),
    };
  },

  $update: async function (id: any, customer: any) {
    customer.updated_at = new Date().toISOString();
    return await _rdb.rel.save('customer', customer);
  },

  $updateBalance: async function (id: any, total: any, reset = false, model, model_id, details) {
    let customer = await this.$get(id);
    if (reset) {
      customer.balance = (customer.balance ? Number(customer.balance) : 0) - total;
      customer.account = await customer.account.deposit(Number(total), model, model_id, details);
    } else {
      customer.balance = (customer.balance ? Number(customer.balance) : 0) + total;
      customer.account = await customer.account.withdraw(Number(total), model, model_id, details);
    }
    return await _rdb.rel.save('customer', customer);
  },
};
