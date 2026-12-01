import { ulid } from 'ulid';
import { _db, _rdb } from './Setup';
import { get, _app_settings } from './AppData';
import { info, error } from '@tauri-apps/plugin-log';
import { Account } from '@app/Models/AccountTransaction';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _supplier = {
  $all: async function () {
    let result = await _rdb.rel.find('supplier');
    return result.suppliers;
  },

  $create: async function (data: any) {
    const supplier = {
      ...data,
      id: ulid(),
      table: 'suppliers',
      account: data.account || new Account(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return await _rdb.rel.save('supplier', supplier);
  },

  $delete: async function (supplier: any) {
    let data = await _db.find({
      limit: 1,
      selector: { 'data.supplier': supplier.id },
    });

    if (data.docs.length) {
      return 'Supplier has attachments, unable to delete.';
    }

    await supplier.account.destroy();
    return _rdb.rel.del('supplier', supplier);
  },

  $get: async function (id: any) {
    let result = await _rdb.rel.find('supplier', id);
    result.suppliers = result.suppliers.map(supplier => {
      supplier.account = new Account(supplier.account);
      return supplier;
    });
    return result.suppliers.length == 1 ? result.suppliers[0] : result.suppliers;
  },

  $findByPhone: async function (phone, include_docs = false) {
    return await _db
      .createIndex({ index: { fields: ['data.phone'] } })
      .then(async res => {
        let suppliers = await _db.find({ include_docs, use_index: [res.id], selector: { 'data.phone': phone } });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('supplier', suppliers.docs);
          if (data.suppliers.length && data.suppliers[0]?.account) {
            data.suppliers[0].account = new Account(data.suppliers[0].account);
          }
          return data.suppliers[0];
        }
        return !!suppliers.docs.length;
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
    // const rows = await _rdb.rel.find('supplier', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('supplier', opts); // without skip
    const total = await _db.allDocs({ startkey: 'supplier', endkey: 'supplier\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'suppliers' ? emit('suppliers') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_supplier = rows.suppliers.pop();
      next_page_start_key = next_supplier.id;
      next_supplier = null;
    }
    previous_page = page;
    return {
      total_db_rows: total.total_rows,
      total_rows: total.rows.length,
      offset: skip,
      // rows: rows.suppliers,
      rows: rows.suppliers.map(supplier => {
        supplier.account = new Account(supplier.account);
        return supplier;
      }),
    };
  },

  $report: async function (page = 1, form = null) {
    let records = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { records: [], suppliers: [] };
    const limit = Number(settings.rows_per_page || 10);

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
        ? { $gte: form.start_date }
        : form.end_date
        ? { $lte: form.end_date }
        : { $exists: true };
    selector['data.supplier'] = form.supplier || { $exists: true };

    const skip = Math.floor(page * limit) - limit;
    await _db.createIndex({ index: { fields: ['data.date', 'data.supplier'] } }).then(async res => {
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
      const suppliers = await _rdb.rel.find(
        'supplier',
        rows.records.map(s => s.supplier)
      );
      rows.suppliers = suppliers.suppliers;
    }

    total = await _db.query(
      function (doc, emit) {
        if (
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.supplier || doc.data.supplier == form.supplier)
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
        p.supplier = rows.suppliers.find(u => u.id == p.supplier);
        return p;
      }),
    };
  },

  $update: async function (id: any, supplier: any) {
    supplier.updated_at = new Date().toISOString();
    return await _rdb.rel.save('supplier', supplier);
  },

  $updateBalance: async function (id: any, total: any, reset = false, model, model_id, details) {
    let supplier = await this.$get(id);
    if (reset) {
      supplier.balance = (supplier.balance ? Number(supplier.balance) : 0) - total;
      supplier.account = await supplier.account.withdraw(Number(total), model, model_id, details);
    } else {
      supplier.balance = (supplier.balance ? Number(supplier.balance) : 0) + total;
      supplier.account = await supplier.account.deposit(Number(total), model, model_id, details);
    }
    return await _rdb.rel.save('supplier', supplier);
  },
};
