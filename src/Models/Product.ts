import { Account } from '@app/Models/AccountTransaction';
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, Length } from 'class-validator';

export class Product {
  id?: string;
  rev?: string;

  @IsOptional()
  photo?: string;

  @IsNotEmpty()
  @IsString()
  @Length(4, 55)
  name: string;

  @IsNotEmpty()
  @IsString()
  @Length(4, 25)
  code: string;

  @IsNotEmpty()
  type?: string;

  @IsNotEmpty()
  @IsString()
  @Length(6, 30)
  symbology: string;

  @IsNotEmpty()
  @IsNumber()
  price: number;

  @IsNotEmpty()
  @IsNumber()
  cost: number;

  @IsOptional()
  alt_name?: string;

  @IsOptional()
  min_price?: number;

  @IsNotEmpty()
  category?: string;

  @IsOptional()
  subcategory?: string | null;

  @IsOptional()
  unit?: string;

  @IsOptional()
  taxes?: Array<any>;

  @IsOptional()
  tax_method?: string;

  @IsOptional()
  @IsNumber()
  quantity?: number;

  @IsOptional()
  alert_quantity?: number;

  @IsOptional()
  items?: Array<any>;

  @IsOptional()
  details?: string;

  @IsOptional()
  trail: Account;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    type: string = 'Standard',
    photo: string = null,
    name: string = null,
    code: string = null,
    symbology: string = 'CODE128',
    cost: number = null,
    price: number = null,
    min_price: number = null,
    category: string = null,
    unit: string = null,
    alt_name: string = null,
    taxes: Array<any> = null,
    tax_method: string = 'Exclusive',
    quantity: number = 0,
    alert_quantity: number = null,
    items: Array<any> = [],
    details: string = '',
    trail: Account = new Account(),
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.type = type;
    this.photo = photo;
    this.name = name;
    this.code = code;
    this.symbology = symbology;
    this.cost = cost;
    this.price = price;
    this.min_price = min_price;
    this.category = category;
    this.unit = unit;
    this.alt_name = alt_name;
    this.taxes = taxes;
    this.tax_method = tax_method;
    this.quantity = quantity;
    this.alert_quantity = alert_quantity;
    this.items = items;
    this.details = details;
    this.trail = trail;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
