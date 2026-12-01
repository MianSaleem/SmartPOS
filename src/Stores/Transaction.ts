import { ulid } from 'ulid';
import { _db, _rdb } from './Setup';
import { get, _app_settings } from './AppData';
import { info, error } from '@tauri-apps/plugin-log';

import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
dayjs.extend(isBetween);
// import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
// import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
// dayjs.extend(isSameOrAfter);
// dayjs.extend(isSameOrBefore);

export const _transaction = {
  $all: async function (account_id) {
    let selector = {};
    selector['data.date'] = { $exists: true };
    selector['data.table'] = 'transactions';
    selector['data.account'] = account_id;
    let opts = { selector, include_docs: true, sort: [{ 'data.date': 'desc' }] };
    return await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.account'] } }).then(async res => {
      return await _db.find({ ...opts, use_index: [res.id] }).then(function (data) {
        return _rdb.rel.parseRelDocs('transaction', data.docs);
      });
    });
  },

  $create: async function (data: any) {
    const transaction = {
      ...data,
      id: ulid(),
      table: 'transactions',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return await _rdb.rel.save('transaction', transaction);
  },

  $delete: async function (transaction: any) {
    return await _rdb.rel.del('transaction', transaction);
  },

  $findByModel: async function (model: string, model_id: string, include_docs = true) {
    return await _db
      .createIndex({ index: { fields: ['data.table', 'data.model', 'data.model_id'] } })
      .then(async res => {
        let transactions = await _db.find({
          include_docs,
          use_index: [res.id],
          selector: { 'data.table': 'transactions', 'data.model': model, 'data.model_id': model_id },
        });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('transactions', transactions.docs);
          return data.transactions[0];
        }
        return !!transactions.docs.length;
      })
      .catch(err => error(err));
  },

  $list: async function (page = 1, { account_id = null, start_date = null, end_date = null } = {}) {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10);
    const skip = Math.floor(page * limit) - limit;
    // const limit = Number(settings.rows_per_page || 10) + 1;
    // const skip = Math.floor(page * (limit - 1)) - (limit - 1);

    let selector = {};
    if (start_date && end_date) {
      start_date = dayjs(start_date + '');
      end_date = dayjs(end_date + '');
    }
    // if (start_date && end_date) {
    //   selector['data.date'] = { $gte: start_date, $lt: end_date };
    // } else {
    //   selector['data.date'] = { $exists: true };
    // }
    // selector['data.table'] = 'transactions';
    // selector['data.account'] = account_id;
    // let opts = { selector, limit, skip, include_docs: true, sort: [{ 'data.date': 'desc' }] };
    // return await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.account'] } }).then(async res => {
    //   return await _db.find({ ...opts, use_index: [res.id] }).then(function (data) {
    //     return _rdb.rel.parseRelDocs('transaction', data.docs);
    //   });
    // });
    let opts = { selector, limit, skip, include_docs: true, descending: true };
    return await _db.query((doc, emit) => {
      if (doc.data.table === 'transactions' && doc.data.account == account_id) {
        if (start_date && end_date) {
          if (doc.data.date) {
            if (dayjs(doc.data.date + '').isBetween(start_date, end_date)) {
              // let date = dayjs(doc.data.date + '');
              // if (start_date.isSameOrAfter(date) && end_date.isSameOrBefore(date)) {
              emit(true);
            }
          }
        } else {
          emit(true);
        }
      }
    }, opts);
  },
};
