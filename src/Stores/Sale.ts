import { format_decimal } from '@helpers/helpers';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { error } from '@tauri-apps/plugin-log';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

export const _sale = {
  $all: async function () {
    let result = await _rdb.rel.find('sale');
    return result.sales;
  },

  $create: function (data: any) {
    const sale = {
      ...data,
      id: ulid(),
      table: 'sales',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return _rdb.rel.save('sale', sale);
  },

  $delete: async function (sale: any) {
    return await _rdb.rel.del('sale', sale);
  },

  $get: async function (id: any) {
    // let _id = _rdb.rel.makeDocID({ type: 'sale', id });
    // let result = await _db.find({ include_docs: true, selector: { _id } });
    // if (result && result.docs && result.docs.length) {
    //   return { ...result.docs[0].data, id: _rdb.rel.parseDocID(result.docs[0]._id)['id'], rev: result.docs[0]._rev };
    // }
    // return null;

    let result = await _rdb.rel.find('sale', id);
    result.sales = result.sales.map(s => {
      s.user = result.users?.find(u => u.id == s.user);
      s.customer = result.customers.find(u => u.id == s.customer);
      return s;
    });
    return result.sales[0];
  },

  $getFrom: async function (date: any, edate: any, user: any, cs = false) {
    let sales = null;
    let selector = {};
    if (cs) {
      selector['data.date'] = { $exists: true };
      selector['data.table'] = 'sales';
      selector['data.status'] = { $ne: 'Completed' };
    } else {
      selector['data.date'] = { $gte: date, $lt: edate };
      selector['data.table'] = 'sales';
      selector['data.status'] = 'Completed';
    }
    if (!user.admin && !user.manager) {
      selector['data.user'] = user.id;
    }
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      sales = await _db.find({
        include_docs: !cs,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'asc' }],
        fields: ['data.date', 'data.grand_total', 'data.total_tax_amount'],
      });
    });

    if (cs) {
      return sales.docs.length;
    }

    return sales.docs
      .map(d => d.data)
      .reduce(function (r, a) {
        // r[a.date] = r[a.date] || [];
        // r[a.date].push(a);
        r[a.date] = r[a.date] ? Number(format_decimal(r[a.date])) : 0;
        r[a.date] += Number(format_decimal(a.grand_total));
        return r;
      }, Object.create(null));
  },

  $getTotal: async function (date: any, edate: any, user: any) {
    let sales = null;
    let selector = {};
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'sales';
    selector['data.status'] = 'Completed';
    selector['data.user'] = user || { $exists: true };
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      sales = await _db.find({
        selector,
        include_docs: true,
        use_index: [res.id],
        fields: ['data.grand_total', 'data.total_tax_amount'],
      });
    });

    return sales.docs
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
        let sales = await _db.find({ include_docs, use_index: [res.id], selector: { 'data.reference': reference, 'data.table': 'sales' } });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('sale', sales.docs);
          return data.sales[0];
        }
        return !!sales.docs.length;
      })
      .catch(err => error(err));
  },

  $list: async function (page = 1, user = null, status = null, query = '') {
    let sales = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { sales: [], customers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);
    await _db.createIndex({ index: { fields: ['data.user', '_id'] } });
    await _db.createIndex({ index: { fields: ['data.customer', '_id'] } });

    // Changes for reverse sorting
    selector['data.date'] = { $gte: null };
    selector['data.table'] = 'sales';
    selector['data.status'] = status ? { $ne: 'Completed' } : { $gte: null };
    selector['data.user'] = !user.admin && !user.manager ? user.id : { $gte: null };

    const skip = Math.floor(page * limit) - limit;
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      sales = await _db.find({
        ...(normalizeSearchQuery(query) ? {} : { skip, limit }),
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
      });
      if (status || (!user.admin && !user.manager)) {
        total = await _db.query(
          function (doc, emit) {
            if (doc.data.table == 'sales') {
              if (status && doc.data.status != 'Completed' && !user.admin && !user.manager && doc.data.user == user.id) {
                emit(doc.data.reference);
              } else if (status && doc.data.status != 'Completed' && !(!user.admin && !user.manager)) {
                emit(doc.data.reference);
              } else if (!status && !user.admin && !user.manager && doc.data.user == user.id) {
                emit(doc.data.reference);
              }
            }
          },
          { include_docs: false }
        );
      }
    });
    rows.sales = sales.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.sales && rows.sales.length) {
      const customers = await _rdb.rel.find(
        'customer',
        rows.sales.map(s => s.customer)
      );
      rows.customers = customers.customers;
      const users = await _rdb.rel.find(
        'user',
        rows.sales.map(s => s.user)
      );
      rows.users = users.users;
    }
    if (!status && (user.admin || user.manager)) {
      total = await _db.allDocs({ startkey: 'sale', endkey: 'sale\ufff0' });
    }

    const mapped = rows.sales.map(p => {
      p.user = rows.users.find(c => c.id == p.user);
      p.customer = rows.customers.find(u => u.id == p.customer);
      return p;
    });
    if (normalizeSearchQuery(query)) {
      const filtered = filterBySearch(mapped, query, [
        'reference',
        'status',
        'note',
        'customer.name',
        'customer.company',
        'user.name',
        'user.username',
      ]);
      return { total_db_rows: filtered.length, ...paginateRows(filtered, page, limit) };
    }
    return {
      total_db_rows: total.total_rows,
      total_rows: total.rows.length,
      offset: skip,
      rows: mapped,
    };
  },

  $report: async function (page = 1, form = null) {
    let sales = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { sales: [], customers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
          ? { $gte: form.start_date }
          : form.end_date
            ? { $lte: form.end_date }
            : { $exists: true };
    selector['data.table'] = 'sales';
    selector['data.status'] = form.status || { $exists: true };
    selector['data.user'] = form.user || { $exists: true };
    selector['data.customer'] = form.customer || { $exists: true };
    selector['data.reference'] = form.reference || { $exists: true };

    const skip = Math.floor(page * limit) - limit;
    await _db
      .createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user', 'data.customer', 'data.reference'] } })
      .then(async res => {
        sales = await _db.find({
          skip,
          limit,
          selector: selector,
          use_index: [res.id],
          sort: [{ 'data.date': 'desc' }],
        });
      });

    rows.sales = sales.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.sales && rows.sales.length) {
      const customers = await _rdb.rel.find(
        'customer',
        rows.sales.map(s => s.customer)
      );
      rows.customers = customers.customers;
      const users = await _rdb.rel.find(
        'user',
        rows.sales.map(s => s.user)
      );
      rows.users = users.users;
    }

    // const fun = doc => {
    //   if (doc.data.table == 'sales' && (!form.status || doc.data.status == form.status)) {
    //     emit(doc.data.reference);
    //   }
    // };

    // var ddoc = {
    //   _id: '_design/sale_report1',
    //   views: {
    //     sale_report1: {
    //       map: function mapFun(doc) {
    //         console.log(doc.data.status == form.status, doc);

    //         if (doc.data.table == 'sales' && (!form?.status || doc.data.status == form.status)) {
    //           emit(doc.data.reference);
    //         }
    //       }.toString(),
    //     },
    //   },
    // };

    // total = await _db
    //   .put(ddoc)
    //   .catch(function (err) {
    //     if (err.name !== 'conflict') {
    //       throw err;
    //     }
    //   })
    //   .then(async function () {
    //     return await _db.query('sale_report', { include_docs: false, startkey: 'sale', endkey: 'sale\ufff0' });
    //   });

    total = await _db.query(
      function (doc, emit) {
        if (
          doc.data.table == 'sales' &&
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.status || doc.data.status == form.status) &&
          (!form?.user || doc.data.user == form.user) &&
          (!form?.customer || doc.data.customer == form.customer) &&
          (!form?.reference || doc.data.reference == form.reference)
        ) {
          emit(doc.data.reference);
        }
      },
      { include_docs: false, startkey: 'sale', endkey: 'sale\ufff0' }
    );

    return {
      total_rows: total.total_rows,
      offset: skip,
      rows: rows.sales.map(p => {
        p.user = rows.users.find(c => c.id == p.user);
        p.customer = rows.customers.find(u => u.id == p.customer);
        return p;
      }),
    };
  },

  $update: async function (id: any, sale: any) {
    sale.updated_at = new Date().toISOString();
    return await _rdb.rel.save('sale', sale);
  },

  $updatePaid: async function (id: any, amount: any, reset = false) {
    let sale = await this.$get(id);
    sale.paid = format_decimal(Number(sale.paid || 0) + (reset ? -Number(amount || 0) : Number(amount || 0)));
    return await _rdb.rel.save('sale', sale);
  },
};
