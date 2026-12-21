import { format_decimal } from '@helpers/helpers';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { error } from '@tauri-apps/plugin-log';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

export const _keeping = {
  $all: async function () {
    let result = await _rdb.rel.find('keeping');
    return result.keepings;
  },

  $create: function (data: any) {
    const keeping = {
      ...data,
      id: ulid(),
      table: 'keepings',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return _rdb.rel.save('keeping', keeping);
  },

  $delete: async function (keeping: any) {
    return await _rdb.rel.del('keeping', keeping);
  },

  $get: async function (id: any) {
    let _id = _rdb.rel.makeDocID({ type: 'keeping', id });
    let result = await _db.find({ include_docs: true, selector: { _id } });
    if (result && result.docs && result.docs.length) {
      return { ...result.docs[0].data, id: _rdb.rel.parseDocID(result.docs[0]._id)['id'], rev: result.docs[0]._rev };
    }
    return null;

    // let result = await _rdb.rel.find('keeping', id);
    // console.log(result);

    // result.keepings = result.keepings.map(p => {
    //   p.customer = result.customers.find(u => u.id == p.customer);
    //   // p.category = result.categories.find(c => c.id == p.category);
    //   // p.taxes = p.taxes.map(it => result.taxes.find(t => t.id == it));
    //   return p;
    // });
    // return result.keepings[0];
  },

  $getFrom: async function (date: any, edate: any, user: any, type: any, cs = false) {
    let keepings = null;
    let selector = {};
    if (cs) {
      selector['data.date'] = { $exists: true };
      selector['data.table'] = 'keepings';
    } else {
      selector['data.date'] = { $gte: date, $lt: edate };
      selector['data.table'] = 'keepings';
    }
    selector['data.type'] = type || { $exists: true };
    selector['data.user'] = !user.admin && !user.manager ? user.id : { $exists: true };
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      keepings = await _db.find({
        include_docs: !cs,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'asc' }],
        fields: ['data.date', 'data.grand_total', 'data.total_tax_amount'],
      });
    });

    if (cs) {
      return keepings.docs.length;
    }

    return keepings.docs
      .map(d => d.data)
      .reduce(function (r, a) {
        // r[a.date] = r[a.date] || [];
        // r[a.date].push(a);
        r[a.date] = r[a.date] ? Number(format_decimal(r[a.date])) : 0;
        r[a.date] += Number(format_decimal(a.grand_total));
        return r;
      }, Object.create(null));
  },

  $getTotal: async function (date: any, edate: any, user: any, type: any) {
    let selector = {};
    let keepings = null;
    let fields = ['data.date', 'data.table', 'data.type', 'data.user'];
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'keepings';
    selector['data.type'] = type || { $gte: null };
    selector['data.user'] = user || { $gte: null };
    await _db.createIndex({ index: { fields } }).then(async res => {
      keepings = await _db.find({
        selector,
        include_docs: true,
        use_index: [res.id],
        fields: ['data.user', 'data.grand_total', 'data.total_tax_amount'],
      });
    });

    return keepings.docs
      .map(d => d.data)
      .reduce(
        (r, a) => {
          r.total += Number(format_decimal(a.grand_total));
          r.total_tax += Number(format_decimal(a.total_tax_amount));
          return r;
        },
        { total: 0, total_tax: 0 }
      );
  },

  $findByReference: async function (reference: string, include_docs = false) {
    return await _db
      .createIndex({ index: { fields: ['data.reference', 'data.table'] } })
      .then(async res => {
        let keepings = await _db.find({
          include_docs,
          use_index: [res.id],
          selector: { 'data.reference': reference, 'data.table': 'keepings' },
        });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('keeping', keepings.docs);
          return data.keepings[0];
        }
        return !!keepings.docs.length;
      })
      .catch(err => error(err));
  },

  $list: async function (page = 1, user = null, type = null, query = '') {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10);
    const skip = Math.floor(page * limit) - limit;

    let opts = normalizeSearchQuery(query)
      ? { include_docs: true, descending: true }
      : { limit, skip, include_docs: true, descending: true };
    // let data = await _db.allDocs({ ...opts, startkey: 'keeping', endkey: 'keeping\ufff0' });

    // let data = await _db.find({ ...opts, selector: { 'data.table': 'keepings' } });
    // let krows = await _rdb.rel.parseRelDocs('keeping', data.docs);

    let data = await _db.query((doc, emit) => {
      if (doc.data.table === 'keepings') {
        emit(true);
      }
    }, opts);
    let krows = data.rows.map(r => r.doc);
    krows = await _rdb.rel.parseRelDocs('keeping', krows);
    const mapped = krows.keepings.map(k => {
      k.user = krows.users.find(c => c.id == k.user);
      k.customer = krows?.customers?.find(u => u.id == k.customer) || {};
      k.supplier = krows?.suppliers?.find(u => u.id == k.supplier) || {};
      return k;
    });
    if (normalizeSearchQuery(query)) {
      const filtered = filterBySearch(mapped, query, [
        'reference',
        'type',
        'status',
        'note',
        'customer.name',
        'customer.company',
        'supplier.name',
        'supplier.company',
        'user.name',
        'user.username',
      ]);
      return { ...data, ...paginateRows(filtered, page, limit) };
    }
    return {
      ...data,
      rows: mapped,
    };

    // let total = null;
    // let selector = {};
    // let keepings = null;
    // let rows = { keepings: [], customers: [], suppliers: [], users: [] };

    // selector['data.date'] = { $gte: null };
    // selector['data.table'] = 'keepings';
    // selector['data.type'] = { $gte: null };
    // selector['data.user'] = { $gte: null };

    // await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.type', 'data.user'] } }).then(async res => {
    //   keepings = await _db.find({
    //     skip,
    //     limit,
    //     selector: selector,
    //     use_index: [res.id],
    //     sort: [{ 'data.date': 'desc' }],
    //   });
    //   if (type) {
    //     total = await _db.query(
    //       function (doc, emit) {
    //         if (doc.data.table == 'keepings') {
    //           if (type && doc.data.type == type) {
    //             emit(doc.data.reference);
    //           }
    //         }
    //       },
    //       { include_docs: false }
    //     );
    //   }
    // });
    // rows.keepings = keepings.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    // if (rows.keepings && rows.keepings.length) {
    //   const customers = await _rdb.rel.find(
    //     'customer',
    //     rows.keepings.map(s => s.customer)
    //   );
    //   rows.customers = customers.customers;
    //   const suppliers = await _rdb.rel.find(
    //     'supplier',
    //     rows.keepings.map(s => s.supplier)
    //   );
    //   rows.suppliers = suppliers.suppliers;
    //   const users = await _rdb.rel.find(
    //     'user',
    //     rows.keepings.map(s => s.user)
    //   );
    //   rows.users = users.users;
    // }
    // if (!type) {
    //   total = await _db.allDocs({ startkey: 'keeping', endkey: 'keeping\ufff0' });
    // }

    // return {
    //   total_db_rows: total.total_rows,
    //   total_rows: total.rows.length,
    //   offset: skip,
    //   rows: rows.keepings.map(p => {
    //     p.user = rows.users.find(c => c.id == p.user);
    //     p.customer = rows.customers.find(u => u.id == p.customer);
    //     p.supplier = rows.suppliers.find(u => u.id == p.supplier);
    //     return p;
    //   }),
    // };
  },

  $report: async function (page = 1, form = null) {
    let total = null;
    let selector = {};
    let keepings = null;
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10);
    let rows = { keepings: [], customers: [], suppliers: [], users: [] };
    let fields = ['data.date', 'data.table', 'data.type', 'data.user', 'data.reference'];

    let existsOrNull = { $or: [{ 'data.customer': { $exists: true } }, { 'data.customer': { $gte: null } }] };

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
          ? { $gte: form.start_date }
          : form.end_date
            ? { $lte: form.end_date }
            : { $exists: true };
    selector['data.table'] = 'keepings';
    selector['data.type'] = form.type || { $exists: true };
    selector['data.user'] = form.user || { $exists: true };
    selector['data.reference'] = form.reference || { $exists: true };
    if (form.customer) {
      selector['data.customer'] = form.customer;
      fields.push('data.customer');
    }
    if (form.supplier) {
      selector['data.supplier'] = form.supplier;
      fields.push('data.supplier');
    }

    const skip = Math.floor(page * limit) - limit;
    await _db.createIndex({ index: { fields } }).then(async res => {
      keepings = await _db.find({
        skip,
        limit,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
      });
    });

    rows.keepings = keepings.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.keepings && rows.keepings.length) {
      const customers = await _rdb.rel.find(
        'customer',
        rows.keepings.map(s => s.customer)
      );
      rows.customers = customers.customers;
      const suppliers = await _rdb.rel.find(
        'supplier',
        rows.keepings.map(s => s.supplier)
      );
      rows.suppliers = suppliers.suppliers;
      const users = await _rdb.rel.find(
        'user',
        rows.keepings.map(s => s.user)
      );
      rows.users = users.users;
    }

    total = await _db.query(
      function (doc, emit) {
        if (
          doc.data.table == 'keepings' &&
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.type || doc.data.type == form.type) &&
          (!form?.user || doc.data.user == form.user) &&
          (!form?.customer || doc.data.customer == form.customer) &&
          (!form?.supplier || doc.data.supplier == form.supplier) &&
          (!form?.reference || doc.data.reference == form.reference)
        ) {
          emit(doc.data.reference);
        }
      },
      { include_docs: false, startkey: 'keeping', endkey: 'keeping\ufff0' }
    );

    return {
      total_rows: total.total_rows,
      offset: skip,
      rows: rows.keepings.map(p => {
        p.user = rows.users.find(c => c.id == p.user);
        p.customer = rows.customers.find(u => u.id == p.customer);
        p.supplier = rows.suppliers.find(u => u.id == p.supplier);
        return p;
      }),
    };
  },

  $update: function (id: any, keeping: any) {
    keeping.updated_at = new Date().toISOString();
    return _rdb.rel.save('keeping', keeping);
  },
};
