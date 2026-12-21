import { format_decimal, generateReference } from '@helpers/helpers';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

// let previous_page = null;
// let next_page_start_key = null;
// let previous_page_start_keys = [];

export const _expense = {
  $all: async function () {
    let result = await _rdb.rel.find('expense');
    return result.expenses;
  },

  $create: async function (data: any) {
    const expense = {
      ...data,
      id: ulid(),
      table: 'expenses',
      reference: data.reference || (await generateReference('expenses')),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return _rdb.rel.save('expense', expense);
  },

  $delete: async function (expense: any) {
    return await _rdb.rel.del('expense', expense);
  },

  $get: async function (id: any) {
    return await _rdb.rel.find('expense', id);
  },

  $getFrom: async function (date: any, edate: any, user: any) {
    let selector = {};
    let expenses = null;
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'expenses';
    if (!user.admin) {
      selector['data.user'] = user.id;
    }
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      expenses = await _db.find({
        include_docs: true,
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
        fields: ['data.date', 'data.amount'],
      });
    });
    return expenses.docs
      .map(d => d.data)
      .reduce(function (r, a) {
        r[a.date] = format_decimal(r[a.date]) || 0;
        r[a.date] += Number(format_decimal(a.amount));
        return r;
      }, Object.create(null));
  },

  $getTotal: async function (date: any, edate: any, user: any) {
    let expenses = null;
    let selector = {};
    selector['data.date'] = { $gte: date, $lt: edate };
    selector['data.table'] = 'expenses';
    selector['data.user'] = user || { $exists: true };
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      expenses = await _db.find({
        selector,
        include_docs: true,
        use_index: [res.id],
        fields: ['data.amount', 'data.tax_amount'],
      });
    });

    return expenses.docs
      .map(d => d.data)
      .reduce(
        (r, a) => {
          r.total += Number(format_decimal(a.amount));
          r.total_tax += Number(format_decimal(a.tax_amount));
          return r;
        },
        { total: 0, total_tax: 0 }
      );
  },

  $list: async function (page = 1, user = null, query = '') {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10);
    const skip = Math.floor(page * limit) - limit;

    // const limit = Number(settings.rows_per_page || 10) + 1;
    // let opts = { limit, startkey: null };
    // const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    // if (page > 1 && page > previous_page) {
    //   opts.startkey = next_page_start_key;
    // } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
    //   opts.startkey = previous_page_start_keys[page];
    // }
    // const rows = await _rdb.rel.find('expense', { limit, skip }); // with skip
    // const rows = await _rdb.rel.find('expense', opts); // without skip
    let selector = {};
    let expenses = null;
    let rows = { expenses: [], users: [] };
    selector['data.date'] = { $gte: null };
    selector['data.table'] = 'expenses';
    selector['data.user'] = !user.admin && !user.manager ? user.id : { $gte: null };
    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      expenses = await _db.find({
        ...(normalizeSearchQuery(query) ? {} : { skip, limit }),
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'desc' }],
      });
    });
    // rows = await _rdb.rel.parseRelDocs('expense', expenses.docs);
    // rows.expenses = rows.expenses.map(e => ({ ...e, user: rows.users.find(u => u.id == e.user) }));
    rows.expenses = expenses.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.expenses && rows.expenses.length) {
      const users = await _rdb.rel.find(
        'user',
        rows.expenses.map(s => s.user)
      );
      rows.users = users.users;
    }

    rows.expenses = rows.expenses.map(e => ({ ...e, user: rows.users.find(u => u.id == e.user) }));

    let total;
    if (!user.admin && !user.manager) {
      total = await _db.query(
        function (doc, emit) {
          if (doc.data.table == 'expenses' && !user.admin && !user.manager && doc.data.user == user.id) {
            emit(doc.data.reference);
          }
        },
        { include_docs: false }
      );
    } else {
      total = await _db.allDocs({ startkey: 'expense', endkey: 'expense\ufff0' });
    }
    // const total = await _db.query(doc => (doc.data.table === 'expenses' ? emit('expenses') : ''), { limit, skip });
    // if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
    //   previous_page_start_keys[page] = next_page_start_key;
    //   let next_expense = rows.expenses.pop();
    //   next_page_start_key = next_expense.id;
    //   next_expense = null;
    // }
    // previous_page = page;
    if (normalizeSearchQuery(query)) {
      const filtered = filterBySearch(rows.expenses, query, ['reference', 'note', 'company', 'tax_number', 'user.name', 'user.username']);
      return { total_db_rows: filtered.length, ...paginateRows(filtered, page, limit) };
    }
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.expenses };
  },

  $report: async function (page = 1, form = null) {
    let expenses = null;
    let total = null;
    let selector = {};
    const settings = get(_app_settings);
    let rows = { expenses: [], customers: [], users: [] };
    const limit = Number(settings.rows_per_page || 10);

    selector['data.date'] =
      form.start_date && form.end_date
        ? { $gte: form.start_date, $lte: form.end_date }
        : form.start_date
          ? { $gte: form.start_date }
          : form.end_date
            ? { $lte: form.end_date }
            : { $exists: true };
    selector['data.table'] = 'expenses';
    selector['data.company'] = form.company || { $gte: null };
    selector['data.tax_number'] = form.tax_no || { $gte: null };
    selector['data.user'] = form.user || { $exists: true };
    selector['data.reference'] = form.reference || { $exists: true };

    const skip = Math.floor(page * limit) - limit;
    await _db
      .createIndex({ index: { fields: ['data.date', 'data.table', 'data.company', 'data.tax_number', 'data.user', 'data.reference'] } })
      .then(async res => {
        expenses = await _db.find({
          skip,
          limit,
          selector,
          use_index: [res.id],
          sort: [{ 'data.date': 'desc' }],
        });
      });
    rows.expenses = expenses.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));

    if (rows.expenses && rows.expenses.length) {
      const users = await _rdb.rel.find(
        'user',
        rows.expenses.map(s => s.user)
      );
      rows.users = users.users;
    }

    total = await _db.query(
      function (doc, emit) {
        if (
          doc.data.table == 'expenses' &&
          (!form?.start_date || doc.data.date >= form.start_date) &&
          (!form?.end_date || doc.data.date <= form.end_date) &&
          (!form?.company || doc.data.company == form.company) &&
          (!form?.tax_no || doc.data.tax_no == form.tax_no) &&
          (!form?.user || doc.data.user == form.user) &&
          (!form?.reference || doc.data.reference == form.reference)
        ) {
          emit(doc.data.reference);
        }
      },
      { include_docs: false, startkey: 'expense', endkey: 'expense\ufff0' }
    );

    return {
      total_rows: total.total_rows,
      offset: skip,
      rows: rows.expenses.map(p => {
        p.user = rows.users.find(c => c.id == p.user);
        p.customer = rows.customers.find(u => u.id == p.customer);
        return p;
      }),
    };
  },

  $update: async function (id: any, expense: any) {
    expense.updated_at = new Date().toISOString();
    return await _rdb.rel.save('expense', expense);
  },
};
