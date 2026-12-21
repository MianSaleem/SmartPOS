import { format_decimal, generateReference } from '@helpers/helpers';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

export const _payment = {
  $all: async function () {
    let result = await _rdb.rel.find('payment');
    return result.payments;
  },

  $create: async function (data: any) {
    const payment = {
      ...data,
      id: ulid(),
      table: 'payments',
      reference: data.reference || (await generateReference('payments')),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return await _rdb.rel.save('payment', payment);
  },

  $delete: function (payment: any) {
    return _rdb.rel.del('payment', payment);
  },

  $get: function (id: any) {
    return _rdb.rel.find('payment', id);
  },

  // Latest supplier payment recorded against a purchase, whether linked directly
  // (payment.purchase) or allocated to it as one of the party's previous dues.
  $getByPurchase: async function (purchaseId: any) {
    let payments = null;
    await _db.createIndex({ index: { fields: ['data.table', 'data.type'] } }).then(async res => {
      payments = await _db.find({
        selector: { 'data.table': 'payments', 'data.type': 'Supplier' },
        use_index: [res.id],
        include_docs: true,
      });
    });
    const rows = (payments?.docs || [])
      .map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }))
      .filter(
        p =>
          (p.purchase?.id || p.purchase) == purchaseId ||
          (Array.isArray(p.allocations) && p.allocations.some(a => a.kind == 'purchase' && (a.id?.id || a.id) == purchaseId))
      )
      .sort(
        (a, b) =>
          String(b.date || b.created_at || '').localeCompare(String(a.date || a.created_at || '')) ||
          String(b.created_at || '').localeCompare(String(a.created_at || ''))
      );
    const payment = rows[0] || null;
    if (payment?.supplier) {
      const suppliers = await _rdb.rel.find('supplier', payment.supplier?.id || payment.supplier);
      payment.supplier = suppliers.suppliers?.find(s => s.id == (payment.supplier?.id || payment.supplier)) || payment.supplier;
    }
    return payment;
  },

  $getFrom: async function (date: any, edate: any, user: any) {
    let selector = {};
    let payments = null;
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'payments';
    if (!user.admin && !user.manager) {
      selector['data.user'] = user.id;
    }
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      payments = await _db.find({
        include_docs: true,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
        fields: ['data.date', 'data.amount', 'data.type'],
      });
    });
    return payments.docs
      .map(d => d.data)
      .reduce(function (r, a) {
        r[a.date] = r[a.date] || 0;
        r[a.date] += a.type == 'Supplier' ? 0 - Number(format_decimal(a.amount)) : Number(format_decimal(a.amount));
        return r;
      }, Object.create(null));
  },

  $getTotal: async function (date: any, edate: any, user: any) {
    let payments = null;
    let selector = {};
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'payments';
    selector['data.user'] = user || { $exists: true };
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      payments = await _db.find({
        selector,
        include_docs: true,
        use_index: [res.id],
        fields: ['data.date', 'data.amount', 'data.type'],
      });
    });

    return payments.docs
      .map(d => d.data)
      .reduce(
        (r, a) => {
          if (a.type == 'Customer') {
            r.received += Number(format_decimal(a.amount));
          } else if (a.type == 'Supplier') {
            r.paid += Number(format_decimal(a.amount));
          }
          return r;
        },
        { received: 0, paid: 0 }
      );
  },

  $list: async function (page = 1, user = null, query = '') {
    let payments = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { payments: [], customers: [], suppliers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);
    await _db.createIndex({ index: { fields: ['data.user', '_id'] } });
    await _db.createIndex({ index: { fields: ['data.customer', '_id'] } });
    await _db.createIndex({ index: { fields: ['data.supplier', '_id'] } });

    // Changes for reverse sorting
    selector['data.date'] = { $gte: null };
    selector['data.table'] = 'payments';
    selector['data.user'] = !user.admin && !user.manager ? user.id : { $gte: null };

    const skip = Math.floor(page * limit) - limit;
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      payments = await _db.find({
        ...(normalizeSearchQuery(query) ? {} : { skip, limit }),
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
      });
    });
    rows.payments = payments.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.payments && rows.payments.length) {
      const customers = await _rdb.rel.find(
        'customer',
        rows.payments
          .map(s => s.customer)
          .filter(s => s)
          .filter((v, i, a) => a.indexOf(v) === i)
      );
      rows.customers = customers.customers;
      const suppliers = await _rdb.rel.find(
        'supplier',
        rows.payments
          .map(s => s.supplier)
          .filter(s => s)
          .filter((v, i, a) => a.indexOf(v) === i)
      );
      rows.suppliers = suppliers.suppliers;
      const users = await _rdb.rel.find(
        'user',
        rows.payments.map(s => s.user)
      );
      rows.users = users.users;
    }
    let total;
    if (!user.admin && !user.manager) {
      total = await _db.query(
        function (doc, emit) {
          if (doc.data.table == 'payments' && !user.admin && !user.manager && doc.data.user == user.id) {
            emit(doc.data.reference);
          }
        },
        { include_docs: false }
      );
    } else {
      total = await _db.allDocs({ startkey: 'payment', endkey: 'payment\ufff0' });
    }

    const mapped = rows.payments.map(p => {
      p.user = rows.users.find(c => c.id == p.user);
      p.customer = rows.customers.find(u => u.id == p.customer);
      p.supplier = rows.suppliers.find(u => u.id == p.supplier);
      return p;
    });
    if (normalizeSearchQuery(query)) {
      const filtered = filterBySearch(mapped, query, [
        'reference',
        'method',
        'type',
        'note',
        'card_number',
        'customer.name',
        'customer.company',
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
    let payments = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { payments: [], customers: [], suppliers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
          ? { $gte: form.start_date }
          : form.end_date
            ? { $lte: form.end_date }
            : { $exists: true };
    selector['data.table'] = 'payments';
    selector['data.method'] = form.method || { $exists: true };
    selector['data.user'] = form.user || { $exists: true };
    selector['data.customer'] = form.customer || { $exists: true };
    selector['data.supplier'] = form.supplier || { $exists: true };
    selector['data.reference'] = form.reference || { $exists: true };

    const skip = Math.floor(page * limit) - limit;
    await _db
      .createIndex({
        index: { fields: ['data.date', 'data.table', 'data.method', 'data.user', 'data.customer', 'data.supplier', 'data.reference'] },
      })
      .then(async res => {
        payments = await _db.find({
          skip,
          limit,
          selector: selector,
          use_index: [res.id],
          sort: [{ 'data.date': 'desc' }],
        });
      });

    rows.payments = payments.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.payments && rows.payments.length) {
      const customers = await _rdb.rel.find(
        'customer',
        rows.payments
          .map(s => s.customer)
          .filter(s => s)
          .filter((v, i, a) => a.indexOf(v) === i)
      );
      rows.customers = customers.customers;
      const suppliers = await _rdb.rel.find(
        'supplier',
        rows.payments
          .map(s => s.supplier)
          .filter(s => s)
          .filter((v, i, a) => a.indexOf(v) === i)
      );
      rows.suppliers = suppliers.suppliers;
      const users = await _rdb.rel.find(
        'user',
        rows.payments.map(s => s.user)
      );
      rows.users = users.users;
    }

    total = await _db.query(
      function (doc, emit) {
        if (
          doc.data.table == 'payments' &&
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.method || doc.data.method == form.method) &&
          (!form?.user || doc.data.user == form.user) &&
          (!form?.customer || doc.data.customer == form.customer) &&
          (!form?.supplier || doc.data.supplier == form.supplier) &&
          (!form?.reference || doc.data.reference == form.reference)
        ) {
          emit(doc.data.reference);
        }
      },
      { include_docs: false, startkey: 'payment', endkey: 'payment\ufff0' }
    );

    return {
      total_rows: total.total_rows,
      offset: skip,
      rows: rows.payments.map(p => {
        p.user = rows.users.find(c => c.id == p.user);
        p.customer = rows.customers.find(u => u.id == p.customer);
        p.supplier = rows.suppliers.find(u => u.id == p.supplier);
        return p;
      }),
    };
  },

  $update: async function (id: any, payment: any) {
    payment.updated_at = new Date().toISOString();
    return await _rdb.rel.save('payment', payment);
  },
};
