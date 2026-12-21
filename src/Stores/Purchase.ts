import { format_decimal } from '@helpers/helpers';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { error } from '@tauri-apps/plugin-log';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

export const _purchase = {
  $all: async function () {
    let result = await _rdb.rel.find('purchase');
    return result.purchases;
  },

  $create: async function (data: any) {
    const purchase = {
      ...data,
      id: ulid(),
      table: 'purchases',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return await _rdb.rel.save('purchase', purchase);
  },

  $delete: function (purchase: any) {
    return _rdb.rel.del('purchase', purchase);
  },

  $get: async function (id: any) {
    let result = await _rdb.rel.find('purchase', id);
    result.purchases = result.purchases.map(p => {
      p.supplier = result.suppliers.find(u => u.id == p.supplier);
      // p.category = result.categories.find(c => c.id == p.category);
      // p.taxes = p.taxes.map(it => result.taxes.find(t => t.id == it));
      return p;
    });
    return result.purchases[0];
  },

  $getFrom: async function (date: any, edate: any, user: any, cs = false) {
    let selector = {};
    let purchases = null;
    if (cs) {
      selector['data.date'] = { $exists: true };
      selector['data.table'] = 'purchases';
      selector['data.status'] = { $ne: 'Completed' };
    } else {
      selector['data.date'] = { $gte: date, $lt: edate };
      selector['data.table'] = 'purchases';
      selector['data.status'] = 'Completed';
    }
    if (!user.admin && !user.manager) {
      selector['data.user'] = user.id;
    }
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      purchases = await _db.find({
        include_docs: !cs,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
        fields: ['data.date', 'data.grand_total'],
      });
    });

    if (cs) {
      return purchases.docs.length;
    }

    return purchases.docs
      .map(d => d.data)
      .reduce(function (r, a) {
        r[a.date] = format_decimal(r[a.date]) || 0;
        r[a.date] += Number(format_decimal(a.grand_total));
        return r;
      }, Object.create(null));
  },

  $getTotal: async function (date: any, edate: any, user: any) {
    let purchases = null;
    let selector = {};
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'purchases';
    selector['data.status'] = 'Completed';
    selector['data.user'] = user || { $exists: true };
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      purchases = await _db.find({
        selector,
        include_docs: true,
        use_index: [res.id],
        fields: ['data.grand_total', 'data.total_tax_amount'],
      });
    });

    return purchases.docs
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
        let purchases = await _db.find({
          include_docs,
          use_index: [res.id],
          selector: { 'data.reference': reference, 'data.table': 'purchases' },
        });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('purchase', purchases.docs);
          return data.purchases[0];
        }
        return !!purchases.docs.length;
      })
      .catch(err => error(err));
  },

  $list: async function (page = 1, user = null, status = null, query = '') {
    let total = null;
    let selector = {};
    let purchases = null;
    const settings = get(_app_settings);
    let rows = { purchases: [], suppliers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);
    await _db.createIndex({ index: { fields: ['data.user', '_id'] } });
    await _db.createIndex({ index: { fields: ['data.supplier', '_id'] } });

    // Changes for reverse sorting
    selector['data.date'] = { $gte: null };
    selector['data.table'] = 'purchases';
    if (status) {
      selector['data.status'] = { $ne: 'Completed' };
    } else {
      selector['data.status'] = { $gte: null };
    }
    if (!user.admin && !user.manager) {
      selector['data.user'] = user.id;
    }
    const skip = Math.floor(page * limit) - limit;
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user'] } }).then(async res => {
      purchases = await _db.find({
        ...(normalizeSearchQuery(query) ? {} : { skip, limit }),
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
      });
      if (status) {
        total = await _db.query(
          function (doc, emit) {
            if (doc.data.table == 'purchases' && doc.data.status != 'Completed') {
              emit(doc.data.reference);
            }
          },
          { include_docs: false }
        );
      }
    });
    rows.purchases = purchases.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));
    if (rows.purchases && rows.purchases.length) {
      const suppliers = await _rdb.rel.find(
        'supplier',
        rows.purchases.map(s => s.supplier)
      );
      rows.suppliers = suppliers.suppliers;
      const users = await _rdb.rel.find(
        'user',
        rows.purchases.map(s => s.user)
      );
      rows.users = users.users;
    }

    if (!status) {
      total = await _db.allDocs({ startkey: 'purchase', endkey: 'purchase\ufff0' });
    }

    const mapped = rows.purchases.map(p => {
      p.user = rows.users.find(c => c.id == p.user);
      p.supplier = rows.suppliers.find(u => u.id == p.supplier);
      return p;
    });
    if (normalizeSearchQuery(query)) {
      const filtered = filterBySearch(mapped, query, [
        'reference',
        'status',
        'note',
        'supplier.name',
        'supplier.company',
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
    let purchases = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { purchases: [], suppliers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
          ? { $gte: form.start_date }
          : form.end_date
            ? { $lte: form.end_date }
            : { $exists: true };
    selector['data.table'] = 'purchases';
    selector['data.status'] = form.status || { $exists: true };
    selector['data.user'] = form.user || { $exists: true };
    selector['data.supplier'] = form.supplier || { $exists: true };
    selector['data.reference'] = form.reference || { $exists: true };

    const skip = Math.floor(page * limit) - limit;
    await _db
      .createIndex({ index: { fields: ['data.date', 'data.table', 'data.status', 'data.user', 'data.supplier', 'data.reference'] } })
      .then(async res => {
        purchases = await _db.find({
          skip,
          limit,
          selector: selector,
          use_index: [res.id],
          sort: [{ 'data.date': 'desc' }],
        });
      });

    rows.purchases = purchases.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.purchases && rows.purchases.length) {
      const suppliers = await _rdb.rel.find(
        'supplier',
        rows.purchases.map(s => s.supplier)
      );
      rows.suppliers = suppliers.suppliers;
      const users = await _rdb.rel.find(
        'user',
        rows.purchases.map(s => s.user)
      );
      rows.users = users.users;
    }

    total = await _db.query(
      function (doc, emit) {
        if (
          doc.data.table == 'purchases' &&
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.status || doc.data.status == form.status) &&
          (!form?.user || doc.data.user == form.user) &&
          (!form?.supplier || doc.data.supplier == form.supplier) &&
          (!form?.reference || doc.data.reference == form.reference)
        ) {
          emit(doc.data.reference);
        }
      },
      { include_docs: false, startkey: 'purchase', endkey: 'purchase\ufff0' }
    );

    return {
      total_rows: total.total_rows,
      offset: skip,
      rows: rows.purchases.map(p => {
        p.user = rows.users.find(c => c.id == p.user);
        p.supplier = rows.suppliers.find(u => u.id == p.supplier);
        return p;
      }),
    };
  },

  $update: async function (id: any, purchase: any) {
    purchase.updated_at = new Date().toISOString();
    return await _rdb.rel.save('purchase', purchase);
  },

  $updatePaid: async function (id: any, amount: any, reset = false) {
    let purchase = await this.$get(id);
    purchase.paid = format_decimal(Number(purchase.paid || 0) + (reset ? -Number(amount || 0) : Number(amount || 0)));
    return await _rdb.rel.save('purchase', purchase);
  },
};
