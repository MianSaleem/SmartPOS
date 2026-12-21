import { _product } from '@app/Stores';
import { to_base_quantity } from '@helpers/Unit';
import { calculate_discount, calculate_tax, format_decimal, format_quantity, format_quantity_decimal } from '@helpers/helpers';
import { _app_settings } from '@stores/AppData';
import { _tax } from '@stores/Tax';
import { get } from 'svelte/store';

export function round_number(n) {
  const app_settings = get(_app_settings);
  if (app_settings.rounding) {
    return Math.round(n / app_settings.rounding) * app_settings.rounding;
  }
  return n;
}

// A sale's grand_total is stored before rounding and `rounding` holds the adjustment, so the
// customer owes grand_total + rounding. Rounded to the configured decimals to avoid float noise.
type OrderAmounts = { grand_total?: number; rounding?: number; paid?: number | boolean; paying?: number; change?: number };

export function sale_payable(sale: OrderAmounts) {
  return format_decimal(Number(sale?.grand_total || 0) + Number(sale?.rounding || 0));
}

export function purchase_balance(purchase: OrderAmounts) {
  return format_decimal(Number(purchase?.grand_total || 0) - Number(purchase?.paid || 0));
}

export function sale_balance(sale: OrderAmounts) {
  return format_decimal(sale_payable(sale) - Number(sale?.paid || 0));
}

// Cash the customer handed over and the change given back, recorded by the POS. Sales saved
// before these were recorded fall back to the amount paid and no change.
export function sale_tendered(sale: OrderAmounts) {
  return format_decimal(sale?.paying ?? sale?.paid);
}

export function sale_change(sale: OrderAmounts) {
  return format_decimal(sale?.change);
}

export function calculateOrder(order, taxes, data, type) {
  if (order.items && order.items.length) {
    // let dItems = order.items.map(i => i.quantity === 0);
    // if (dItems) {
    //   return order;
    // }
    let field = type == 'purchase' ? 'cost' : 'price';
    const app_settings = get(_app_settings);

    order.total = 0;
    order.grand_total = 0;
    order.order_tax_amount = 0;
    order.total_tax_amount = 0;
    order.product_tax_amount = 0;
    order.order_discount_amount = 0;
    order.total_discount_amount = 0;
    order.product_discount_amount = 0;
    order.items = order.items
      .map(i => {
        if (i.quantity !== 0) {
          i.tax_amount = 0;
          i.discount_amount = 0;
          i.discount_amount = 0;
          i.unit_price = Number(i.price);
          i.quantity = format_quantity_decimal(i.quantity);
          i.base_quantity = i.quantity;
          if (i.unit_name) {
            if (i.unit.name != i.unit_name) {
              let su = i.unit.subunits.find(u => u.name == i.unit_name);
              i.base_quantity = to_base_quantity(i.quantity, su);
              i.unit_price = to_base_quantity(i.unit_price, su);
            }
          }
          if (i.discount) {
            i.discount_amount = calculate_discount(i[field], i.discount);
          } else if (order.discount) {
            order.order_discount_amount += calculate_discount(i[field], order.discount);
          }
          i.total = format_decimal(Number(i.base_quantity) * (Number(i[field]) - Number(i.discount_amount)));
          if (i.all_taxes && i.all_taxes.length) {
            i.taxes = i.all_taxes
              .filter(t => {
                if (t.state) {
                  let relation = data.find(c => c.id == (type == 'purchase' ? order.supplier : order.customer));
                  let same = relation && relation.state == app_settings.state;
                  return t.same ? same : !same;
                }
                return true;
              })
              .map(t => t.id);
            i.taxes.map(tId => {
              let tax = taxes.find(t => t.id == tId);
              if (tax) {
                i.tax_amount += calculate_tax(i.total, tax.rate, i.tax_method);
              }
            });
          }
          if (i.tax_method != 'Inclusive') {
            i.unit_price += Number(i.tax_amount) / Number(i.quantity);
          }
          i.quantity = Number(format_quantity(i.quantity));
          i.out_of_stock = i.quantity > i.available;
          i.total = i.tax_method == 'Inclusive' ? i.total : format_decimal(i.total + i.tax_amount);
          order.product_discount_amount += Number(i.discount_amount);
          order.product_tax_amount += Number(i.tax_amount);
          order.total += format_decimal(i.total);
          return i;
        }
        return false;
      })
      .filter(i => i);

    if (order.items.length) {
      // order.order_discount_amount = calculate_discount(order.total - order.product_discount_amount, order.discount);
      order.total_discount_amount = format_decimal(Number(order.product_discount_amount) + Number(order.order_discount_amount));

      if (order.taxes && order.taxes.length) {
        order.taxes.map(tId => {
          let tax = taxes.find(t => t.id == tId);
          let tax_amount = calculate_tax(order.total - order.product_discount_amount, tax.rate, order.tax_method);
          order.order_tax_amount += tax_amount;
        });
      }
      order.total_tax_amount = format_decimal(order.order_tax_amount) + format_decimal(order.product_tax_amount);
      order.grand_total =
        format_decimal(order.total - order.order_discount_amount) +
        (order.tax_method == 'Inclusive' ? 0 : format_decimal(order.order_tax_amount));
      if (app_settings.rounding) {
        let round_number = format_decimal(Math.round(order.grand_total / app_settings.rounding) * app_settings.rounding);
        order.rounding = Number(round_number) - order.grand_total;
      }
    }
  }
  return order;
}

export async function onlyDiscount(event) {
  let skeys = ['Shift', 'Backspace', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
  if (skeys.includes(event.key)) {
    return true;
  }

  let allowed = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '%'];
  if (allowed.includes(event.key) && !event.target.value.includes('%')) {
    return true;
  }

  event.preventDefault();
  return false;
}

export async function taxSummary(order, by_cost = false) {
  let taxes = [];
  let all_taxes = await _tax.$all();
  let field = by_cost ? 'cost' : 'price';
  await order.items.map(i => {
    if (i.taxes && i.taxes.length) {
      i.taxes.map(tId => {
        let t = all_taxes.find(at => at.id == tId);
        let existing_tax = taxes.find(ex => ex.id == t.id);
        let amount = calculate_tax(i.total, t.rate, i.tax_method);
        let total = i.tax_method == 'Inclusive' ? format_decimal(i.total - amount) : format_decimal(i.total);
        if (existing_tax) {
          existing_tax.total += total;
          existing_tax.amount += amount;
          existing_tax.quantity += i.base_quantity;
        } else {
          taxes.push({
            id: t.id,
            code: t.code,
            name: t.name,
            rate: t.rate,
            total: total,
            amount: amount,
            quantity: i.base_quantity,
          });
        }
      });
    }
  });

  if (order.taxes && order.taxes.length) {
    await order.taxes.map(t => {
      t = all_taxes.find(at => at.id == t);
      let existing_tax = taxes.find(ex => ex.id == t.id);
      let amount = calculate_tax(order.total, t.rate, order.tax_method);
      let total = order.tax_method == 'Inclusive' ? format_decimal(order.total - amount) : format_decimal(order.total);
      if (existing_tax) {
        existing_tax.quantity += 1;
        existing_tax.total += total;
        existing_tax.amount += amount;
      } else {
        taxes.push({
          id: t.id,
          quantity: 1,
          code: t.code,
          name: t.name,
          rate: t.rate,
          total: total,
          amount: amount,
        });
      }
    });
  }
  return taxes;
}

export async function syncProductQuantity(sale, type = 'sale', reset = false) {
  if (reset) {
    let productIds = sale.items.map(i => i.product);
    let products = await _product.$getByIds(productIds);
    for (const p of products) {
      let i = sale.items.find(i => i.product == p.id);
      if (i) {
        if (p.type == 'Combo') {
          if (p.items && p.items.length) {
            let comboProductIds = p.items.map(ci => ci.id);
            let comboProducts = await _product.$getByIds(comboProductIds);
            for (const cp of comboProducts) {
              let ci = p.items.find(ci => ci.id == cp.id);
              if (ci) {
                cp.quantity =
                  type == 'purchase'
                    ? Number(cp.quantity) - Number(ci.quantity) * Number(i.base_quantity)
                    : Number(cp.quantity) + Number(ci.quantity) * Number(i.base_quantity);
                await _product.$update(cp.id, cp);
              }
            }
          }
        } else {
          p.quantity = type == 'purchase' ? Number(p.quantity) - Number(i.base_quantity) : Number(p.quantity) + Number(i.base_quantity);
          await _product.$update(p.id, p);
        }
      }
    }
  } else {
    let productIds = sale.items.map(i => i.product);
    let products = await _product.$getByIds(productIds);
    for (const p of products) {
      let i = sale.items.find(i => i.product == p.id);
      if (i) {
        if (p.type == 'Combo') {
          if (p.items && p.items.length) {
            let comboProductIds = p.items.map(ci => ci.id);
            let comboProducts = await _product.$getByIds(comboProductIds);
            for (const cp of comboProducts) {
              let ci = p.items.find(ci => ci.id == cp.id);
              if (ci) {
                cp.quantity =
                  type == 'purchase'
                    ? Number(cp.quantity) + Number(ci.quantity) * Number(i.base_quantity)
                    : Number(cp.quantity) - Number(ci.quantity) * Number(i.base_quantity);
                await _product.$update(cp.id, cp);
              }
            }
          }
        } else {
          p.quantity = type == 'purchase' ? Number(p.quantity) + Number(i.base_quantity) : Number(p.quantity) - Number(i.base_quantity);
          await _product.$update(p.id, p);
        }
      }
    }
  }
}

export async function syncProductQuantityForKeeping(order, should_add = true, reset = false) {
  if (reset) {
    should_add = !should_add;
  }

  let productIds = order.items.map(i => i.product);
  let products = await _product.$getByIds(productIds);
  for (const p of products) {
    let i = order.items.find(i => i.product == p.id);
    if (i) {
      if (p.type == 'Combo') {
        if (p.items && p.items.length) {
          let comboProductIds = p.items.map(ci => ci.id);
          let comboProducts = await _product.$getByIds(comboProductIds);
          for (const cp of comboProducts) {
            let ci = p.items.find(ci => ci.id == cp.id);
            if (ci) {
              cp.quantity = should_add
                ? Number(cp.quantity) + Number(ci.quantity) * Number(i.base_quantity)
                : Number(cp.quantity) - Number(ci.quantity) * Number(i.base_quantity);
              await _product.$update(cp.id, cp);
            }
          }
        }
      } else {
        p.quantity = should_add ? Number(p.quantity) + Number(i.base_quantity) : Number(p.quantity) - Number(i.base_quantity);
        await _product.$update(p.id, p);
      }
    }
  }
}
