import { ulid } from 'ulid';
import { _db, _rdb } from './Setup';
import { get, _app_settings } from './AppData';
import { info, error } from '@tauri-apps/plugin-log';

let previous_page = null;
let next_page_start_key = null;
let previous_page_start_keys = [];

export const _product_trail = {
  $create: async function (data: any) {
    let product_trail = {
      ...data,
      id: ulid(),
      table: 'product_trails',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return await _rdb.rel.save('product_trail', product_trail);
  },

  $createMany: async function (data: any, type: string, model = 'sale', action = 'created') {
    for await (const item of data.items) {
      let product_trail = {
        type,
        model,
        action,
        debit: 0,
        credit: 0,
        model_id: data.id,
        quantity: Number(item.quantity),
        product: item.product?.id || item.product,
      };

      product_trail[type] = Number(item.quantity);
      await this.$create(product_trail);
    }
  },

  $delete: async function (product_trail: any) {
    return _rdb.rel.del('product_trail', product_trail);
  },

  $deleteFor: async function (model_id: string, model = 'sale') {
    try {
      let records = await this.$findForModel(model_id, model);
      for await (const product_trail of records) {
        await this.$delete(product_trail);
      }
      return records.length + ' record(s) deleted.';
    } catch (e) {
      return e.message;
    }
  },

  $findForModel: async function (model_id: string, model = 'sale') {
    let data = { docs: [] };
    await _db.createIndex({ index: { fields: ['data.table, data.model', 'data.model_id'] } }).then(async res => {
      data = await _db.find({
        limit: 1,
        use_index: [res.id],
        selector: { 'data.table': 'product_trails', 'data.model': model, 'data.model_id': model_id },
      });
    });

    if (data.docs.length) {
      throw new Error(`There is no product trail record for the model ${model} with id of ${model_id}.`);
    }

    return data.docs;
  },

  $list: async function (product: string, page = 1) {
    const settings = get(_app_settings);
    const limit = Number(settings.rows_per_page || 10) + 1;

    const skip = Math.floor(page * (limit - 1)) - (limit - 1);
    // let opts = { limit, skip, selector: { 'data.table': 'product_trails', 'data.product': product } };

    // delete empty product rows
    // let rows = await _db.query(
    //   (doc, emit) => {
    //     if (doc.data.table === 'product_trails' && doc.data.product == null) {
    //       emit([doc.data.created_at, doc.data.model_id]);
    //     }
    //   },
    //   { limit, skip, include_docs: true }
    //   // { limit, skip, descending: true, include_docs: true }
    // );
    // console.log('🚀 ~ file: ProductTrail.ts:88 ~ rows:', rows);
    // for await (const row of rows) {
    //   _db.remove(row.doc);
    // }

    // var ddoc = {
    //   _id: '_design/idx-product_trails_index_product',
    //   views: {
    //     by_product: {
    //       map: function (doc) {
    //         if (doc.data.table === 'product_trails') {
    //           emit(doc.data.product);
    //         } else {
    //           emit([doc.data.created_at, doc.data.model_id]);
    //         }
    //       }.toString(),
    //     },
    //   },
    // };

    // let data = await _db
    //   .put(ddoc)
    //   .then(async () => {
    //     return await _db.query(
    //       'idx-product_trails_index_product/by_product',
    //       { limit, skip, include_docs: true, key: product }
    //       // { limit, skip, descending: true, include_docs: true }
    //     );
    //   })
    //   .catch(err => error(err));

    let data = await _db.query(
      (doc, emit) => {
        if (doc.data.table === 'product_trails' && doc.data.product == product) {
          emit([doc.data.created_at, doc.data.model_id]);
        }
      },
      { limit, skip, include_docs: true }
      // { limit, skip, descending: true, include_docs: true }
    );

    return data;

    // const rows = await _rdb.rel.find('product_trail', opts);
    // const total = await _db.query(
    //   doc => (doc.data.table === 'product_trails' && doc.data.product == product ? emit('product_trails') : ''),
    //   { limit, skip }
    // );

    // var ddoc = {
    //   _id: '_design/product_trails_index',
    //   views: {
    //     index: {
    //       map: function mapFun(doc) {
    //         if (doc.data.table === 'product_trails' && doc.data.product == product) {
    //           emit(doc.data.table);
    //         }
    //       }.toString(),
    //     },
    //   },
    // };
    const total = await _db
      .createIndex({
        index: { fields: ['data.table', 'data.product'] },
      })
      // const total = await _db
      //   .put(ddoc)
      //   .catch(function (err) {
      //     if (err.name !== 'conflict') {
      //       throw err;
      //     }
      //   })
      .then(async result => {
        return await _db.find({ ...opts, use_index: [result.id] });
        // return await _db.query('_design/product_trails_index', {
        //   key: product,
        // });
      })
      .catch(err => error(err));
    // console.log(rows, total);

    return {
      offset: skip,
      rows: total.docs,
      total_rows: total.docs.length,
      // total_db_rows: total.total_rows,
      // rows: rows.product_trails.map(t => {
      //   t.product = rows.products?.find(p => p.id == t.product);
      //   return t;
      // }),
    };
  },
};
