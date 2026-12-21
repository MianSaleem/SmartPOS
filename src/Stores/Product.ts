import { Account } from '@app/Models/AccountTransaction';
import { filterBySearch, normalizeSearchQuery, paginateRows } from '@helpers/listSearch';
import { error } from '@tauri-apps/plugin-log';
import { ulid } from 'ulid';
import { _app_settings, get } from './AppData';
import { _db, _rdb } from './Setup';
import { findByField } from './findBy';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _product = {
  $all: async function () {
    let result = await _rdb.rel.find('product');
    return result.products;
  },

  $create: async function (data: any, attachments: any[] = []) {
    let product = {
      ...data,
      id: ulid(),
      table: 'products',
      trail: data.trail || new Account(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    delete product.photo;
    product.trail = await product.trail.deposit(Number(product.quantity), 'product', product.id, 'Product Created');
    let result = await _rdb.rel.save('product', product);
    if (result.id) {
      product = await this.$get(result.id);
      // await _rdb.rel.save('product', product);
      if (attachments.length) {
        await _rdb.rel.putAttachment('product', product, 'photo', attachments[0].data.split('base64,').pop(), attachments[0].type);
        product.photo = _rdb.rel.getAttachment('product', product.id, 'photo');
      }
      return product;
    }
    return result;
  },

  $delete: async function (product: any) {
    let data = { docs: [] };
    await _db.createIndex({ index: { fields: ['data.items'] } }).then(async res => {
      data = await _db.find({
        limit: 1,
        use_index: [res.id],
        selector: { 'data.items': { $elemMatch: { product: product.id } } },
      });
    });

    if (data.docs.length) {
      return 'Unable to delete products, it is attached to other records.';
    }

    await product.trail.destroy();
    return _rdb.rel.del('product', product);
  },

  $get: async function (id: any) {
    let result = await _rdb.rel.find('product', id);
    result.products = result.products.map(p => {
      p.trail = new Account(p.trail);
      p.unit = result.units?.find(u => u.id == p.unit) || '';
      p.category = result.categories.find(c => c.id == p.category);
      p.taxes = p.taxes.map(it => result.taxes.find(t => t.id == it));
      return p;
    });
    try {
      result.products[0].photo = await _rdb.rel.getAttachment('product', result.products[0].id, 'photo');
    } catch (error) {
      result.products[0].photo = null;
    }
    return result.products[0];
  },

  $findByCode: async function (code: string, include_docs = false) {
    try {
      const products = await findByField('product', 'products', 'code', code);
      if (include_docs) {
        if (products.length && products[0]?.trail) {
          products[0].trail = new Account(products[0].trail);
        }
        return products[0];
      }
      return !!products.length;
    } catch (err) {
      error(String(err));
    }
  },

  $getLowStock: async function (total = false, query = '', page = 1) {
    // var get_low_stock_products = {
    //   _id: '_design/get_low_stock_products',
    //   views: {
    //     get_low_stock_products: {
    //       map: function mapFun(doc) {
    //         if (doc.data.table == 'products' && doc.data.alert_quantity && Number(doc.data.quantity) <= Number(doc.data.alert_quantity)) {
    //           emit(doc.data.alert_quantity);
    //         }
    //       }.toString(),
    //     },
    //   },
    // };

    // try {
    //   await _db.put(get_low_stock_products);
    // } catch (err) {
    //   if (err.name !== 'conflict') {
    //     throw err;
    //   }
    // }
    // let data = await _db.query('get_low_stock_products', { include_docs: true });

    let data = await _db.query(
      function (doc, emit) {
        if (doc.data.table == 'products' && doc.data.alert_quantity && Number(doc.data.quantity) <= Number(doc.data.alert_quantity)) {
          emit(doc.data.alert_quantity);
        }
      },
      { include_docs: true }
    );

    if (total) {
      return data.total_rows;
    }

    data.rows = data.rows.map(r => r.doc);
    let rows = await _db.rel.parseRelDocs('product', data.rows);

    const mapped = rows.products.map(p => {
      p.trail = new Account(p.trail);
      p.unit = rows.units?.find(u => u.id == p.unit) || '';
      p.category = rows.categories.find(c => c.id == p.category);
      p.taxes = p.taxes.map(it => rows.taxes.find(t => t.id == it));
      return p;
    });
    if (normalizeSearchQuery(query)) {
      const settings = get(_app_settings);
      const filtered = filterBySearch(mapped, query, [
        'name',
        'code',
        'alt_name',
        'symbology',
        'type',
        'category.name',
        'unit.name',
        'taxes.name',
      ]);
      return paginateRows(filtered, page, Number(settings.rows_per_page || 10));
    }
    return {
      total_rows: data.total_rows,
      offset: data.offset,
      rows: mapped,
    };
  },

  $list: async function (page = 1, query = '') {
    const settings = get(_app_settings);
    if (normalizeSearchQuery(query)) {
      const all = await _rdb.rel.find('product');
      const mapped = (all.products || []).map((p: any) => {
        p.trail = new Account(p.trail);
        p.unit = all.units?.find((u: any) => u.id == p.unit) || '';
        p.category = all.categories.find((c: any) => c.id == p.category);
        p.taxes = (p.taxes || []).map((it: any) => all.taxes.find((t: any) => t.id == it));
        return p;
      });
      const filtered = filterBySearch(mapped, query, [
        'name',
        'code',
        'alt_name',
        'symbology',
        'type',
        'category.name',
        'unit.name',
        'taxes.name',
      ]);
      const paged = paginateRows(filtered, page, Number(settings.rows_per_page || 10));
      paged.rows = await Promise.all(
        paged.rows.map(async (p: any) => {
          try {
            p.photo = await _rdb.rel.getAttachment('product', p.id, 'photo');
          } catch (error) {
            p.photo = null;
          }
          return p;
        })
      );
      return { total_db_rows: filtered.length, ...paged };
    }
    const limit = Number(settings.rows_per_page || 10) + 1;

    let opts = { limit, startkey: null };
    const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    if (page > 1 && page > previous_page) {
      opts.startkey = next_page_start_key;
    } else if (page > 1 && page < previous_page && previous_page_start_keys[page]) {
      opts.startkey = previous_page_start_keys[page];
    }
    // const rows = await _rdb.rel.find('product', { limit, skip }); // with skip
    const rows = await _rdb.rel.find('product', opts); // without skip
    const total = await _db.allDocs({ startkey: 'product', endkey: 'product\ufff0' });
    // const total = await _db.query(doc => (doc.data.table === 'products' ? emit('products') : ''), { limit, skip });
    if (total.rows.length > skip && total.rows.length > page * (limit - 1)) {
      previous_page_start_keys[page] = next_page_start_key;
      let next_product = rows.products.pop();
      next_page_start_key = next_product.id;
      next_product = null;
    }
    previous_page = page;

    rows.products = await Promise.all(
      rows.products.map(async p => {
        try {
          p.photo = await _rdb.rel.getAttachment('product', p.id, 'photo');
        } catch (error) {
          p.photo = null;
        }
        return p;
      })
    );

    return {
      total_db_rows: total.total_rows,
      total_rows: total.rows.length,
      offset: skip,
      rows: rows.products.map(p => {
        p.trail = new Account(p.trail);
        p.unit = rows.units?.find(u => u.id == p.unit) || '';
        p.category = rows.categories.find(c => c.id == p.category);
        p.taxes = p.taxes.map(it => rows.taxes.find(t => t.id == it));
        return p;
      }),
    };
  },

  $searchProducts: async function (query: string, getAll = true) {
    let find = new RegExp(query, 'i');

    let data = await _db.query(
      (doc, emit) => {
        if (getAll && doc.data.table === 'products' && (find.test(doc.data.code) || find.test(doc.data.name))) {
          emit(doc);
        } else if (doc.data.table === 'products' && doc.data.type != 'Combo' && (find.test(doc.data.code) || find.test(doc.data.name))) {
          emit(doc);
        }
      },
      { limit: 10, include_docs: false }
    );
    data = data.rows.map(r => r.key);
    data = await _rdb.rel.parseRelDocs('product', data);
    data.products = data.products.map(p => {
      p.trail = new Account(p.trail);
      p.unit = data.units?.find(u => u.id == p.unit) || '';
      p.category = data.categories.find(c => c.id == p.category);
      p.taxes = p.taxes.map(it => data.taxes.find(t => t.id == it));
      return p;
    });

    return data.products;

    // return await _db
    //   .createIndex({ index: { fields: ['data.table', 'data.type'] } })
    //   .then(async res => {
    //     let products = await _db.find({
    //       limit: 10,
    //       include_docs: true,
    //       use_index: [res.id],
    //       selector: {
    //         $and: [
    //           { 'data.table': 'products' },
    //           { 'data.type': getAll ? { $exists: true } : { $ne: 'Combo' } },
    //           { $or: [{ 'data.code': { $regex: find } }, { 'data.name': { $regex: find } }] },
    //         ],
    //       },
    //     });
    //     let data = await _rdb.rel.parseRelDocs('product', products.docs);
    //     data.products = data.products.map(p => {
    //       p.trail = new Account(p.trail);
    //       p.unit = data.units?.find(u => u.id == p.unit) || '';
    //       p.category = data.categories.find(c => c.id == p.category);
    //       p.taxes = p.taxes.map(it => data.taxes.find(t => t.id == it));
    //       return p;
    //     });
    //     return data.products;
    //   })
    //   .catch(err => error(err));
  },

  $getByIds: async function (Ids: Object) {
    let data = await _rdb.rel.find('product', Ids);
    data.products = data.products.map(p => {
      p.trail = new Account(p.trail);
      p.unit = data.units?.find(u => u.id == p.unit) || '';
      p.category = data.categories.find(c => c.id == p.category);
      p.taxes = p.taxes.map(it => data.taxes.find(t => t.id == it));
      return p;
    });
    return data.products;
  },

  $update: async function (id: any, product: any, attachments: any[] = []) {
    delete product.photo;
    if (!attachments.length) {
      let op = await this.$get(id);
      if (op.photo) {
        let reader = new FileReader();
        reader.readAsDataURL(op.photo);
        reader.onloadend = () => {
          let attachment = { data: reader.result, type: reader.result.toString().split(';base64').shift().replace('data:', '') };
          attachments = [attachment];
        };
      }
    }
    product.updated_at = new Date().toISOString();
    let result = await _rdb.rel.save('product', product);
    if (result.id) {
      product = await this.$get(result.id);
      if (attachments.length) {
        await _rdb.rel.putAttachment('product', product, 'photo', attachments[0].data.split('base64,').pop(), attachments[0].type);
        product.photo = _rdb.rel.getAttachment('product', product.id, 'photo');
      }
      return product;
    }
    return result;
  },
};
