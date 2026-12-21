import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _tax = {
  $all: async function () {
    let result = await _rdb.rel.find('tax');
    return result.taxes;
  },

  $create: function (data: any) {
    var tax = {
      ...data,
      id: ulid(),
      table: 'taxes',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return _rdb.rel.save('tax', tax);
  },

  $delete: async function (tax: any) {
    let data = { docs: [] };
    await _db.createIndex({ index: { fields: ['data.taxes'] } }).then(async res => {
      data = await _db.find({
        limit: 1,
        use_index: [res.id],
        selector: { 'data.taxes': { $elemMatch: tax.id } },
      });
    });

    if (data.docs.length) {
      return 'Unable to delete tax, it attached to other records.';
    }

    return _rdb.rel.del('tax', tax);
  },

  $get: function (id: any) {
    return _rdb.rel.find('tax', id);
  },

  $list: async function (page = 1, query = '') {
    const settings = get(_app_settings);
    if (normalizeSearchQuery(query)) {
      const all = await _rdb.rel.find('tax');
      const filtered = filterBySearch(all.taxes || [], query, ['name', 'code', 'type']);
      return { total_db_rows: filtered.length, ...paginateRows(filtered, page, Number(settings.rows_per_page || 10)) };
    }
    const limit = Number(settings.rows_per_page || 10) + 1;

    let opts = { limit, startkey: null };
    const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    if (page > 1 && page > previous_page) {
      opts.startkey = next_page_start_key;
    } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
      opts.startkey = previous_page_start_keys[page];
    }
    // const rows = await _rdb.rel.find('tax', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('tax', opts); // without skip
    const total = await _db.allDocs({ startkey: 'tax', endkey: 'tax\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'taxes' ? emit('taxes') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_tax = rows.taxes.pop();
      next_page_start_key = next_tax.id;
      next_tax = null;
    }
    previous_page = page;
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.taxes };
  },

  // $list: async function (page = 1) {
  //   // return await _rdb.rel.find('tax', { limit: 10 });
  //   return _db.query(doc => (doc.data.table === 'taxes' ? emit('taxes') : ''), {
  //     limit: 10,
  //     key: 'taxes',
  //     include_docs: true,
  //     skip: Math.floor(page * 10) - 10,
  //   });
  // },

  $update: function (id: any, tax: any) {
    tax.updated_at = new Date().toISOString();
    return _rdb.rel.save('tax', tax);
  },
};
