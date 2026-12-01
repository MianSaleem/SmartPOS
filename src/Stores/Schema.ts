const schema = [
  {
    singular: 'category',
    plural: 'categories',
    relations: { products: { hasMany: { type: 'product', options: { async: true, queryInverse: 'category' } } } },
  },
  {
    singular: 'product',
    plural: 'products',
    relations: { category: { belongsTo: 'category' }, unit: { belongsTo: 'unit' }, taxes: { hasMany: 'tax' } },
  },
  { singular: 'group', plural: 'groups', relations: { users: { hasMany: 'user' } } },
  { singular: 'expense', plural: 'expenses' },
  // { singular: 'product_trail', plural: 'product_trails', relations: { product: { belongsTo: 'product' } } },
  { singular: 'unit', plural: 'units' },
  { singular: 'tax', plural: 'taxes' },
  { singular: 'printer', plural: 'printers' },
  { singular: 'setting', plural: 'settings' },
  { singular: 'gift_card', plural: 'gift_cards' },
  {
    singular: 'user',
    plural: 'users',
    relations: { group: { belongsTo: 'group' }, sales: { hasMany: { type: 'sale', options: { queryInverse: 'user' } } } },
  },
  { singular: 'transaction', plural: 'transactions' },
  {
    singular: 'customer',
    plural: 'customers',
    relations: {
      sales: { hasMany: { type: 'sale', options: { async: true, queryInverse: 'customer' } } },
      payments: { hasMany: { type: 'payment', options: { async: true, queryInverse: 'customer' } } },
    },
  },
  {
    singular: 'supplier',
    plural: 'suppliers',
    relations: {
      payments: { hasMany: { type: 'payment', options: { async: true, queryInverse: 'supplier' } } },
      purchases: { hasMany: { type: 'purchase', options: { async: true, queryInverse: 'supplier' } } },
    },
  },
  { singular: 'payment', plural: 'payments', relations: { sale: { belongsTo: 'sale' }, purchase: { belongsTo: 'purchase' } } },
  { singular: 'order', plural: 'orders', relations: { customer: { belongsTo: 'customer' }, user: { belongsTo: 'user' } } },
  {
    singular: 'register',
    plural: 'registers',
    relations: { user: { belongsTo: 'user' }, sales: { hasMany: { type: 'sale', options: { async: true, queryInverse: 'register' } } } },
  },
  {
    singular: 'sale',
    plural: 'sales',
    relations: {
      user: { belongsTo: 'user' },
      customer: { belongsTo: 'customer' },
      register: { belongsTo: 'register' },
      payments: { hasMany: { type: 'payment', options: { async: true, queryInverse: 'sale' } } },
    },
  },
  { singular: 'purchase', plural: 'purchases', relations: { supplier: { belongsTo: 'supplier' }, user: { belongsTo: 'user' } } },
  {
    singular: 'keeping',
    plural: 'keepings',
    relations: { customer: { belongsTo: 'customer' }, supplier: { belongsTo: 'supplier' }, user: { belongsTo: 'user' } },
  },
];
export { schema };
