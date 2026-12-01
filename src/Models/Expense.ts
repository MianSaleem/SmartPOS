import dayjs from 'dayjs';
import { IsDateString, Length, IsString, IsOptional, IsNotEmpty, IsNumber } from 'class-validator';

export class Expense {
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
  attachment?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsNotEmpty()
  @IsNumber()
  net_amount: number;

  @IsNotEmpty()
  @IsNumber()
  tax_amount: number;

  @IsNotEmpty()
  @IsNumber()
  total: number;

  @IsOptional()
  company?: string;

  @IsOptional()
  tax_number?: string;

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
    amount: number = null,
    user: string = null,
    attachment: string = null,
    note: string = null,
    net_amount: number = 0,
    tax_amount: number = 0,
    total: number = 0,
    company: string = null,
    tax_number: string = null,
    taxes: Array<any> = [],
    tax_method: string = 'Inclusive',
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.date = date;
    this.reference = reference;
    this.amount = amount;
    this.user = user;
    this.attachment = attachment;
    this.note = note;
    this.net_amount = net_amount;
    this.tax_amount = tax_amount;
    this.total = total;
    this.company = company;
    this.tax_number = tax_number;
    this.taxes = taxes;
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
