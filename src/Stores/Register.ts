import { format_decimal } from '@helpers/helpers';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { info } from '@tauri-apps/plugin-log';
import { writable } from 'svelte/store';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

// Store to hold the currently open register
export const _open_register = writable(null);

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _register = {
  $all: async function () {
    let result = await _rdb.rel.find('register');
    return result.registers;
  },

  $list: async function (page = 1, query = '') {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10) + 1;
    const skip = Math.floor(page * limit) - limit;

    let selector = {
      'data.table': 'registers',
      'data.opened_at': { $gte: null },
    };

    let result: any = {};
    await _db
      .createIndex({
        index: { fields: ['data.opened_at'] },
      })
      .then(async res => {
        result = await _db.find({
          ...(normalizeSearchQuery(query) ? {} : { skip, limit }),
          selector,
          include_docs: true,
          use_index: [res.id],
          sort: [{ 'data.opened_at': 'desc' }],
        });
      });

    const rows =
      result.docs?.map((doc: any) => ({
        ...doc.data,
        id: _rdb.rel.parseDocID(doc._id).id,
        rev: doc._rev,
      })) || [];

    // let opts = { limit, startkey: null };
    // const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    // if (page > 1 && page > previous_page) {
    //   opts.startkey = next_page_start_key;
    // } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
    //   opts.startkey = previous_page_start_keys[page];
    // }
    // opts.sort = [{ 'data.opened_at': 'desc' }];
    // // const rows = await _rdb.rel.find('register', { limit, skip }); // with skip
    // const rows = await _rdb.rel.find('register', opts); // without skip
    const total = await _db.allDocs({ startkey: 'register', endkey: 'register\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'categories' ? emit('categories') : ''), { limit, skip });
    // if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
    //   previous_page_start_keys[page] = next_page_start_key;
    //   let next_register = rows.registers.pop();
    //   next_page_start_key = next_register.id;
    //   next_register = null;
    // }
    previous_page = page;
    if (normalizeSearchQuery(query)) {
      const users = rows.length ? await _rdb.rel.find('user', [...new Set(rows.map((r: any) => r.user).filter(Boolean))]) : { users: [] };
      const mapped = rows.map((r: any) => ({ ...r, user: users.users?.find((u: any) => u.id == r.user) || r.user }));
      const filtered = filterBySearch(mapped, query, ['reference', 'status', 'note', 'user.name', 'user.username', 'user']);
      return { total_db_rows: filtered.length, ...paginateRows(filtered, page, Number(settings.rows_per_page || 10)) };
    }
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows };
  },

  $create: async function (data: any) {
    const register = {
      ...data,
      id: ulid(),
      table: 'registers',
      status: 'Open',
      total: null,
      totals: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return await _rdb.rel.save('register', register);
  },

  $delete: async function (register: any) {
    return await _rdb.rel.del('register', register);
  },

  $get: async function (id: any) {
    let result = await _rdb.rel.find('register', id);
    result.registers = result.registers.map(r => {
      r.user = result.users?.find(u => u.id == r.user);
      return r;
    });
    return result.registers[0];
  },

  // Get the currently open register
  $getOpen: async function () {
    let selector = {
      'data.table': 'registers',
      'data.status': 'Open',
    };

    await _db.createIndex({
      index: { fields: ['data.table', 'data.status', 'data.opened_at'] },
    });

    let result = await _db.find({
      selector,
      include_docs: true,
      limit: 1,
      sort: [{ 'data.table': 'asc' }, { 'data.status': 'asc' }, { 'data.opened_at': 'desc' }],
    });

    if (result.docs.length) {
      const doc = result.docs[0];
      const register = {
        ...doc.data,
        id: _rdb.rel.parseDocID(doc._id).id,
        rev: doc._rev,
      };
      _open_register.set(register);
      return register;
    }

    _open_register.set(null);
    return null;
  },

  // Open a new register
  $open: async function (user: string, cash_in_hand: number, note: string = '') {
    // Check if there's already an open register
    const openRegister = await this.$getOpen();
    if (openRegister) {
      throw new Error('A register is already open. Please close it before opening a new one.');
    }

    const register = {
      opened_at: new Date().toISOString(),
      user,
      cash_in_hand,
      status: 'Open',
      total: null,
      totals: [],
      note,
    };

    const result = await this.$create(register);
    if (result) {
      if (result.registers && result.registers.length) {
        const newRegister = result.registers[0];
        _open_register.set(newRegister);
        await info(`Register opened: ${newRegister.id} by user: ${user}`);
        return newRegister;
      }
      if (result.id) {
        const newRegister = await this.$get(result.id);
        _open_register.set(newRegister);
        await info(`Register opened: ${newRegister.id} by user: ${user}`);
        return newRegister;
      }
    }
    throw new Error('Failed to open register: ' + JSON.stringify(result));
  },

  // Close the register and calculate totals
  $close: async function (register: any, submittedTotals: any = {}, totals: any = {}, note: string = '') {
    if (!register || !register.id) {
      throw new Error('Invalid register');
    }

    if (register.status === 'Closed') {
      throw new Error('Register is already closed');
    }

    // Get all sales for this register
    const sales = await this.$getSales(register.id);

    // Calculate totals by payment method
    // const totals = [];
    // const paymentTotals = {};
    let grandTotal = 0;

    for (const sale of sales) {
      grandTotal += sale.grand_total || 0;

      // Group by payment methods
      // if (sale.payments && Array.isArray(sale.payments)) {
      //   for (const payment of sale.payments) {
      //     const method = payment.method || 'Cash';
      //     if (!paymentTotals[method]) {
      //       paymentTotals[method] = 0;
      //     }
      //     paymentTotals[method] += payment.amount || 0;
      //   }
      // }
    }

    // Convert payment totals to array
    // for (const [method, amount] of Object.entries(paymentTotals)) {
    //   totals.push({ method, amount: format_decimal(amount) });
    // }

    // Convert submitted totals to array
    const submitted_totals = [];
    for (const [method, amount] of Object.entries(submittedTotals)) {
      submitted_totals.push({ method, amount: format_decimal(amount) });
    }

    // Update register
    const updatedRegister = {
      ...register,
      closed_at: new Date().toISOString(),
      status: 'Closed',
      total: format_decimal(grandTotal),
      totals,
      submitted_totals,
      note: note || register.note,
      updated_at: new Date().toISOString(),
    };

    const result = await _rdb.rel.save('register', updatedRegister);
    _open_register.set(null);
    await info(`Register closed: ${register.id}, Total: ${grandTotal}`);
    return result;
  },

  // Get all sales for a specific register
  $getSales: async function (registerId: string) {
    let selector = {
      'data.table': 'sales',
      'data.register_id': registerId,
      'data.status': 'Completed',
    };

    let result = {};
    await _db
      .createIndex({
        index: { fields: ['data.table', 'data.register_id', 'data.status'] },
      })
      .then(async res => {
        result = await _db.find({
          selector,
          include_docs: true,
          use_index: [res.id],
        });
      });

    return result?.docs?.map((doc: any) => ({
      ...doc.data,
      id: _rdb.rel.parseDocID(doc._id).id,
      rev: doc._rev,
    }));

    // // Get all sale IDs
    // const saleIds = result.docs.map(doc => _rdb.rel.parseDocID(doc._id).id);

    // if (saleIds.length === 0) {
    //   return [];
    // }

    // // Use relational-pouch to fetch sales with their payments
    // const salesResult = await _rdb.rel.find('sale', saleIds);

    // return salesResult.sales || [];
  },

  // Get all payments for a specific register (alternative direct query method)
  $getPayments: async function (registerId: string) {
    let selector = {
      'data.table': 'payments',
      'data.register_id': registerId,
    };
    let result = {};
    await _db
      .createIndex({
        index: { fields: ['data.table', 'data.register_id'] },
      })
      .then(async res => {
        result = await _db.find({
          selector,
          include_docs: true,
          use_index: [res.id],
        });
      });

    return result?.docs?.map((doc: any) => ({
      ...doc.data,
      id: _rdb.rel.parseDocID(doc._id).id,
      rev: doc._rev,
    }));
  },

  // Get registers within a date range
  $getFrom: async function (date: any, edate: any) {
    let selector = {
      'data.table': 'registers',
      'data.opened_at': { $gte: date, $lt: edate },
    };

    let result = {};
    await _db
      .createIndex({
        index: { fields: ['data.opened_at'] },
      })
      .then(async res => {
        result = await _db.find({
          selector,
          include_docs: true,
          use_index: [res.id],
          sort: [{ 'data.opened_at': 'desc' }],
        });
      });

    return result.docs.map(doc => ({
      ...doc.data,
      id: _rdb.rel.parseDocID(doc._id).id,
      rev: doc._rev,
    }));
  },

  $update: async function (register: any) {
    register.updated_at = new Date().toISOString();
    return await _rdb.rel.save('register', register);
  },

  // Get register summary (for reports)
  $getSummary: async function (registerId: string) {
    const register = await this.$get(registerId);
    const sales = await this.$getSales(registerId);

    let totalSales = 0;
    let totalTax = 0;
    let totalDiscount = 0;
    const paymentTotals: any = {};

    for (const sale of sales) {
      totalSales += sale.grand_total || 0;
      totalTax += sale.total_tax_amount || 0;
      totalDiscount += sale.total_discount_amount || 0;

      // Calculate payment method totals from sales
      if (sale.payments && Array.isArray(sale.payments)) {
        for (const payment of sale.payments) {
          const method = payment.method || 'Cash';
          if (!paymentTotals[method]) {
            paymentTotals[method] = 0;
          }
          paymentTotals[method] += payment.amount || 0;
        }
      }
    }

    if (Object.keys(paymentTotals).length === 0) {
      // Fallback: Get payments directly if not found in sales
      const payments = await this.$getPayments(registerId);
      for (const payment of payments) {
        const method = payment.method || 'Cash';
        if (!paymentTotals[method]) {
          paymentTotals[method] = 0;
        }
        paymentTotals[method] += payment.amount || 0;
      }
    }

    // Convert payment totals to array
    const calculatedTotals = [];
    for (const [method, amount] of Object.entries(paymentTotals)) {
      calculatedTotals.push({ method, amount: format_decimal(amount as number) });
    }

    return {
      register,
      sales,
      salesCount: sales.length,
      totalSales: format_decimal(totalSales),
      totalTax: format_decimal(totalTax),
      totalDiscount: format_decimal(totalDiscount),
      expectedCash: format_decimal((register.cash_in_hand || 0) + totalSales),
      paymentMethodTotals: calculatedTotals,
    };
  },
};
