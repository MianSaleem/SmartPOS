import { Account } from '@app/Models/AccountTransaction';
import { IsDateString, Length, IsString, IsEmail, IsOptional, IsNotEmpty, IsNumber } from 'class-validator';

export class Customer {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsString()
  @Length(4, 36)
  name: string;

  @IsOptional()
  @Length(4, 40)
  company?: string;

  @IsNotEmpty()
  @IsString()
  @Length(6, 30)
  phone: string;

  @IsOptional()
  @IsEmail()
  email: string;

  @IsOptional()
  address?: string;

  @IsOptional()
  state?: string;

  @IsOptional()
  country?: string;

  @IsNotEmpty()
  @IsNumber()
  due_limit: number;

  @IsOptional()
  account: Account;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    name: string = null,
    company: string = null,
    phone: string = null,
    email: string = null,
    address: string = null,
    state: string = null,
    country: string = null,
    due_limit: number = null,
    account: Account = new Account(),
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.name = name;
    this.company = company;
    this.phone = phone;
    this.email = email;
    this.address = address;
    this.state = state;
    this.country = country;
    this.due_limit = due_limit;
    this.account = account;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
