import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, Length } from 'class-validator';
import dayjs from 'dayjs';

export class Payment {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsDateString()
  date: string;

  @IsOptional()
  @IsString()
  @Length(4, 36)
  reference?: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsNotEmpty()
  user: string;

  @IsOptional()
  method: string;

  @IsNotEmpty()
  type: string;

  @IsOptional()
  customer?: string;

  @IsOptional()
  card_number?: string;

  @IsOptional()
  supplier?: string;

  @IsOptional()
  sale?: string;

  @IsOptional()
  purchase?: string;

  // How the amount was spread across the party's due sales/purchases (see Helpers/paymentAllocation)
  @IsOptional()
  allocations?: Array<any>;

  @IsOptional()
  @IsString()
  register_id?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    date: string = dayjs().format('YYYY-MM-DD'),
    reference: string = null,
    amount: number = null,
    user: string = null,
    type: string = 'Customer',
    customer: string = null,
    supplier: string = null,
    sale: string = null,
    purchase: string = null,
    method: string = null,
    register_id: string = null,
    note: string = null,
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.date = date;
    this.reference = reference;
    this.amount = amount;
    this.user = user;
    this.type = type;
    this.customer = customer;
    this.supplier = supplier;
    this.sale = sale;
    this.purchase = purchase;
    this.method = method;
    this.register_id = register_id;
    this.note = note;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
