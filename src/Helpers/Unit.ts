import { _tax } from '@stores/Tax';
import { format_decimal, format_quantity_decimal } from '@helpers/helpers';

export function to_base_amount(value: number, unit: any) {
  return format_decimal(to_base(value, unit));
}

export function to_base_quantity(value: number, unit: any) {
  return format_quantity_decimal(to_base(value, unit));
}

export function to_base(value: number, unit: any) {
  let base_value = value;
  if (unit && unit.conversion_operator) {
    switch (unit.conversion_operator) {
      case '*':
        base_value = value * unit.conversion_value;
        break;
      case '/':
        base_value = value / unit.conversion_value;
        break;
      case '+':
        base_value = value + unit.conversion_value;
        break;
      case '-':
        base_value = value - unit.conversion_value;
        break;
      default:
        base_value = value;
    }
  }
  return base_value;
}
