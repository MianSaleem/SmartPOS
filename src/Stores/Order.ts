import { ulid } from 'ulid';
import { _db, _rdb } from './Setup';

export const _order = {
  $all: async function (user = null) {
    let orders;
    let selector = {};
    selector['data.date'] = { $gte: null };
    selector['data.table'] = 'orders';
    if (!user.admin) {
      selector['data.user'] = user.id;
    }

    await _db.createIndex({ index: { fields: ['data.date', 'data.table', 'data.user'] } }).then(async res => {
      orders = await _db.find({
        selector: selector,
        use_index: [res.id],
        sort: [{ 'data.date': 'asc' }],
      });
    });

    return orders.docs.map(d => ({ ...d.data, id: _rdb.rel.parseDocID(d._id)['id'], rev: d._rev }));
  },

  $save: async function (data: any) {
    let order = { ...data, table: 'orders' };
    // delete order.order_id;
    // delete order.order_rev;
    if (order.id) {
      order.updated_at = new Date().toISOString();
    } else {
      order = {
        ...order,
        id: ulid(),
        table: 'orders',
        order_ref: order.order_ref || 'A' + (Math.random() * (999 - 99) + 99 + '').split('.')[0],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      delete order.rev;
    }
    // console.log(order);
    return await _rdb.rel.save('order', order);
  },

  $delete: async function (order: any) {
    return await _rdb.rel.del('order', order);
  },

  $get: async function (id: any) {
    let _id = _rdb.rel.makeDocID({ type: 'order', id });
    let result = await _db.find({ include_docs: true, selector: { _id } });
    if (result && result.docs && result.docs.length) {
      return { ...result.docs[0].data, id: _rdb.rel.parseDocID(result.docs[0]._id)['id'], rev: result.docs[0]._rev };
    }
    return null;
  },
};
