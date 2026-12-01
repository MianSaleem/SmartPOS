import { IsOptional, IsNotEmpty, IsNumber, ArrayMaxSize, IsArray } from 'class-validator';

export class SaleItem {
  @IsOptional()
  id?: string;

  @IsNotEmpty()
  product: string;

  @IsNotEmpty()
  code: string;

  @IsNotEmpty()
  name: string;

  @IsNotEmpty()
  @IsNumber()
  quantity: number;

  @IsNotEmpty()
  @IsNumber()
  cost: number;

  @IsNotEmpty()
  @IsNumber()
  price: number;

  @IsNotEmpty()
  @IsNumber()
  unit_price: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  taxes?: Array<any>;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  all_taxes?: Array<any>;

  @IsNotEmpty()
  @IsNumber()
  total: number;

  @IsOptional()
  discount?: string;

  @IsNotEmpty()
  @IsNumber()
  discount_amount: number;

  @IsNotEmpty()
  @IsNumber()
  tax_amount: number;

  @IsOptional()
  comment?: string;

  @IsOptional()
  tax_method?: string;

  @IsOptional()
  unit?: string;

  @IsOptional()
  unit_name?: string;

  @IsNotEmpty()
  type?: string;

  @IsOptional()
  items?: Array<any>;

  constructor(
    id: string = null,
    product: string = null,
    code: string = null,
    name: string = null,
    quantity: number = null,
    cost: number = null,
    price: number = null,
    total: number = null,
    tax_amount: number = null,
    discount: string = null,
    discount_amount: number = 0,
    comment: string = null,
    taxes: Array<any> = [],
    all_taxes: Array<any> = [],
    tax_method: string = 'Exclusive',
    unit: string = null,
    unit_name: string = null,
    type: string = 'Standard',
    items: Array<any> = []
  ) {
    this.id = id;
    this.product = product;
    this.code = code;
    this.name = name;
    this.quantity = quantity;
    this.cost = cost;
    this.price = price;
    this.total = total;
    this.tax_amount = tax_amount;
    this.discount = discount;
    this.discount_amount = discount_amount;
    this.comment = comment;
    this.taxes = taxes;
    this.all_taxes = all_taxes;
    this.tax_method = tax_method;
    this.unit = unit;
    this.unit_name = unit_name;
    this.type = type;
    this.items = items;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
