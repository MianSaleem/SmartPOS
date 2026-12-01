import { IsDateString, Length, IsString, IsEmail, IsOptional, IsNotEmpty, IsNumberString, IsNumber } from 'class-validator';

export class GiftCard {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsNumberString()
  @Length(4, 25)
  number: string;

  @IsOptional()
  @IsString()
  customer_id: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsOptional()
  @IsDateString()
  expiry_date: string;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    number: string = null,
    customer_id: string = null,
    amount: number = null,
    expiry_date: string = null,
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.number = number;
    this.customer_id = customer_id;
    this.amount = amount;
    this.expiry_date = expiry_date;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
