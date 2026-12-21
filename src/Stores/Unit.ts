import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _unit = {
  $all: async function () {
    let result = await _rdb.rel.find('unit');
    return result.units;
  },

  $create: function (data: any) {
    const unit = {
      ...data,
      id: ulid(),
      table: 'units',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return _rdb.rel.save('unit', unit);
  },

  $delete: async function (unit: any) {
    let data = await _db.find({
      limit: 1,
      selector: { 'data.unit': unit.id },
    });

    if (data.docs.length) {
      return 'Unable to delete unit, it is used for product.';
    }

    return _rdb.rel.del('unit', unit);
  },

  $get: function (id: any) {
    return _rdb.rel.find('unit', id);
  },

  $list: async function (page = 1, query = '') {
    const settings = get(_app_settings);
    if (normalizeSearchQuery(query)) {
      const all = await _rdb.rel.find('unit');
      const filtered = filterBySearch(all.units || [], query, ['name', 'code', 'subunits.name', 'subunits.code']);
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
    // const rows = await _rdb.rel.find('unit', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('unit', opts); // without skip
    const total = await _db.allDocs({ startkey: 'unit', endkey: 'unit\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'units' ? emit('units') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_unit = rows.units.pop();
      next_page_start_key = next_unit.id;
      next_unit = null;
    }
    previous_page = page;
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.units };
  },

  $update: function (id: any, unit: any) {
    unit.updated_at = new Date().toISOString();
    return _rdb.rel.save('unit', unit);
  },
};
