import { ulid } from 'ulid';
import { _db, _rdb } from './Setup';
import { get, _app_settings } from './AppData';
import { info, error } from '@tauri-apps/plugin-log';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _category = {
  $all: async function () {
    let result = await _rdb.rel.find('category');
    return result.categories;
  },

  $create: function (data: any) {
    const category = {
      ...data,
      id: ulid(),
      table: 'categories',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return _rdb.rel.save('category', category);
  },

  $delete: async function (category: any) {
    let data = await _db.find({
      limit: 1,
      selector: { 'data.category': category.id },
    });

    if (data.docs.length) {
      return 'Unable to delete category, it is has products.';
    }

    return _rdb.rel.del('category', category);
  },

  $findByName: async function (name: string, include_docs = false) {
    return await _db
      .createIndex({ index: { fields: ['data.name'] } })
      .then(async res => {
        let categories = await _db.find({ include_docs, use_index: [res.id], selector: { 'data.name': name } });
        if (include_docs) {
          let data = await _rdb.rel.parseRelDocs('category', categories.docs);
          return data.categories[0];
        }
        return !!categories.docs.length;
      })
      .catch(err => error(err));
  },

  $get: async function (id: any) {
    let result = await _rdb.rel.find('category', id);
    return result.categories[0];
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
    // const rows = await _rdb.rel.find('category', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('category', opts); // without skip
    const total = await _db.allDocs({ startkey: 'category', endkey: 'category\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'categories' ? emit('categories') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_category = rows.categories.pop();
      next_page_start_key = next_category.id;
      next_category = null;
    }
    previous_page = page;
    return { total_db_rows: total.total_rows, total_rows: total.rows.length, offset: skip, rows: rows.categories };
  },

  $products: async function (category: any, subcategory: any = null) {
    await _db.createIndex({ index: { fields: ['data.product', '_id'] } });
    let result = await _db.rel.findHasMany('product', 'category', category.id);

    if (subcategory) {
      result.products = result.products.filter(
        p => p.subcategory?.code == (subcategory?.code || subcategory) || p.subcategory == (subcategory?.code || subcategory)
      );
    }

    result.products = await Promise.all(
      result.products.map(async p => {
        try {
          p.photo = await _rdb.rel.getAttachment('product', p.id, 'photo');
        } catch (error) {
          p.photo = null;
        }
        return p;
      })
    );
    return result.products;
  },

  $update: function (id: any, category: any) {
    category.updated_at = new Date().toISOString();
    return _rdb.rel.save('category', category);
  },
};
