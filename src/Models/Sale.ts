import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayNotEmpty,
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import dayjs from 'dayjs';
import { SaleItem } from './SaleItem';

export class Sale {
  id?: string;
  rev?: string;
  order_id?: string;
  order_ref?: string;

  @IsNotEmpty()
  @IsDateString()
  date: string;

  @IsOptional()
  @IsDateString()
  due_date: string | Date;

  @IsOptional()
  @Length(4, 26)
  reference?: string;

  @IsNotEmpty()
  @IsString()
  customer: string;

  @IsNotEmpty()
  user: string;

  @IsOptional()
  @IsString()
  register_id?: string;

  @IsNotEmpty()
  @IsIn(['Pending', 'Completed'])
  status: string;

  @ArrayNotEmpty()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  items?: Array<SaleItem>;

  @IsNotEmpty()
  @IsNumber()
  total: number;

  @IsOptional()
  discount?: string;

  @IsNotEmpty()
  @IsNumber()
  product_discount_amount: number;

  @IsNotEmpty()
  @IsNumber()
  order_discount_amount: number;

  @IsNotEmpty()
  @IsNumber()
  total_discount_amount: number;

  @IsNotEmpty()
  @IsNumber()
  product_tax_amount: number;

  @IsNotEmpty()
  @IsNumber()
  order_tax_amount: number;

  @IsNotEmpty()
  @IsNumber()
  total_tax_amount: number;

  @IsNotEmpty()
  @IsNumber()
  rounding: number;

  @IsNotEmpty()
  @IsNumber()
  grand_total: number;

  @IsBoolean()
  paid: boolean;

  // Amount the customer handed over at the POS, and the change given back (absent on older sales).
  @IsOptional()
  @IsNumber()
  paying?: number;

  @IsOptional()
  @IsNumber()
  change?: number;

  @IsOptional()
  note?: string;

  @IsOptional()
  taxes?: Array<any>;

  @IsOptional()
  tax_method?: string;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    order_id: string = null,
    order_ref: string = null,
    date: string = dayjs().format('YYYY-MM-DD'),
    reference: string = null,
    status: string = 'Completed',
    due_date: string | Date = null,
    customer: string = null,
    user: string = null,
    register_id: string = null,
    items: Array<any> = [],
    total: number = null,
    discount: string = null,
    product_discount_amount: number = 0,
    order_discount_amount: number = 0,
    total_discount_amount: number = 0,
    taxes: Array<any> = [],
    product_tax_amount: number = 0,
    order_tax_amount: number = 0,
    total_tax_amount: number = 0,
    rounding: number = 0,
    grand_total: number = null,
    paid: boolean = false,
    note: string = null,
    tax_method: string = 'Exclusive',
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.order_id = order_id;
    this.order_ref = order_ref;
    this.date = date;
    this.reference = reference;
    this.status = status;
    this.due_date = due_date;
    this.customer = customer;
    this.user = user;
    this.register_id = register_id;
    this.items = items;
    this.total = total;
    this.discount = discount;
    this.product_discount_amount = product_discount_amount;
    this.order_discount_amount = order_discount_amount;
    this.total_discount_amount = total_discount_amount;
    this.taxes = taxes;
    this.product_tax_amount = product_tax_amount;
    this.order_tax_amount = order_tax_amount;
    this.total_tax_amount = total_tax_amount;
    this.rounding = rounding;
    this.grand_total = grand_total;
    this.paid = paid;
    this.note = note;
    this.tax_method = tax_method;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
