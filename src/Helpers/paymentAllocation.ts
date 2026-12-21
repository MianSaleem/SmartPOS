import { format_decimal } from '@helpers/helpers';
import { purchase_balance, sale_balance } from '@helpers/Order';
import { _purchase } from '@stores/Purchase';
import { _sale } from '@stores/Sale';

// How a payment was spread across the party's due orders. Stored on the payment record so that
// editing or deleting it can reverse exactly these amounts. Payments saved before allocations
// existed fall back to their single linked sale/purchase amount.
export type PaymentAllocation = { kind: 'sale' | 'purchase'; id: string; amount: number };

const refId = (v: any) => v?.id || v;

export function paymentAllocationsFor(payment: any): PaymentAllocation[] {
  if (Array.isArray(payment?.allocations) && payment.allocations.length) {
    return payment.allocations
      .filter((a: any) => a?.id && Number(a.amount) > 0)
      .map((a: any) => ({ kind: a.kind, id: refId(a.id), amount: Number(a.amount) }));
  }
  if (payment?.type == 'Customer' && payment.sale && Number(payment.amount) > 0) {
    return [{ kind: 'sale', id: refId(payment.sale), amount: Number(payment.amount) }];
  }
  if (payment?.type == 'Supplier' && payment.purchase && Number(payment.amount) > 0) {
    return [{ kind: 'purchase', id: refId(payment.purchase), amount: Number(payment.amount) }];
  }
  return [];
}

export async function reversePaymentAllocations(payment: any) {
  for (const allocation of paymentAllocationsFor(payment)) {
    if (allocation.kind == 'sale') {
      await _sale.$updatePaid(allocation.id, allocation.amount, true);
    } else if (allocation.kind == 'purchase') {
      await _purchase.$updatePaid(allocation.id, allocation.amount, true);
    }
  }
}

// Applies a payment to the party's previous due orders, oldest first. A payment linked to a
// specific sale/purchase settles that order first, then any remainder goes to the other dues.
// Anything left over after all dues are cleared is not forced onto an order — it stays as the
// party's advance balance, which $updateBalance already records for the full amount.
// Returns the allocations applied (to be stored on the payment record).
export async function allocatePayment(payment: any): Promise<PaymentAllocation[]> {
  let remaining = format_decimal(Number(payment?.amount || 0));
  if (remaining <= 0) return [];

  const byDate = (a: any, b: any) =>
    String(a.date || '').localeCompare(String(b.date || '')) || String(a.created_at || '').localeCompare(String(b.created_at || ''));

  let orders: Array<{ kind: 'sale' | 'purchase'; id: string; due: number; date: any; created_at: any }> = [];
  let linkedId: any = null;
  if (payment.type == 'Customer') {
    const customerId = refId(payment.customer);
    linkedId = refId(payment.sale);
    orders = ((await _sale.$all()) || [])
      .filter((s: any) => s.status == 'Completed' && refId(s.customer) == customerId)
      .map((s: any) => ({ kind: 'sale' as const, id: s.id, due: sale_balance(s), date: s.date, created_at: s.created_at }));
  } else if (payment.type == 'Supplier') {
    const supplierId = refId(payment.supplier);
    linkedId = refId(payment.purchase);
    orders = ((await _purchase.$all()) || [])
      .filter((p: any) => p.status == 'Completed' && refId(p.supplier) == supplierId)
      .map((p: any) => ({ kind: 'purchase' as const, id: p.id, due: purchase_balance(p), date: p.date, created_at: p.created_at }));
  } else {
    return [];
  }

  orders.sort(byDate);
  if (linkedId) {
    orders = [...orders.filter(o => o.id == linkedId), ...orders.filter(o => o.id != linkedId)];
  }

  const allocations: PaymentAllocation[] = [];
  for (const order of orders) {
    if (remaining <= 0) break;
    const due = format_decimal(Number(order.due || 0));
    if (due <= 0) continue;
    const amount = format_decimal(Math.min(remaining, due));
    allocations.push({ kind: order.kind, id: order.id, amount });
    remaining = format_decimal(remaining - amount);
  }

  for (const allocation of allocations) {
    if (allocation.kind == 'sale') {
      await _sale.$updatePaid(allocation.id, allocation.amount);
    } else {
      await _purchase.$updatePaid(allocation.id, allocation.amount);
    }
  }
  return allocations;
}
