import dayjs from 'dayjs';
import { PurchaseItem } from './PurchaseItem';
import {
  IsDateString,
  Length,
  IsString,
  IsOptional,
  IsNotEmpty,
  IsNumber,
  IsIn,
  ArrayNotEmpty,
  ArrayMinSize,
  ArrayMaxSize,
  IsBoolean,
} from 'class-validator';

export class Purchase {
  id?: string;
  rev?: string;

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
  supplier: string;

  @IsNotEmpty()
  user: string;

  @IsNotEmpty()
  @IsIn(['Pending', 'Ordered', 'Completed'])
  status: string;

  @ArrayNotEmpty()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  items?: Array<PurchaseItem>;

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
  grand_total: number;

  @IsBoolean()
  paid: boolean;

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
    date: string = dayjs().format('YYYY-MM-DD'),
    reference: string = null,
    status: string = 'Completed',
    due_date: string | Date = null,
    supplier: string = null,
    user: string = null,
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
    grand_total: number = null,
    paid: boolean = false,
    note: string = null,
    tax_method: string = 'Exclusive',
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.date = date;
    this.reference = reference;
    this.status = status;
    this.due_date = due_date;
    this.supplier = supplier;
    this.user = user;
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
