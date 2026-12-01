import dayjs from 'dayjs';

import { IsDateString, Length, IsString, IsOptional, IsNotEmpty, IsNumber, IsIn } from 'class-validator';

export class Register {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsDateString()
  opened_at: string;

  @IsOptional()
  @IsDateString()
  closed_at: string | Date;

  @IsOptional()
  @Length(4, 26)
  reference?: string;

  @IsNotEmpty()
  user: string;

  @IsNotEmpty()
  @IsIn(['Open', 'Closed'])
  status: string;

  @IsNotEmpty()
  @IsNumber()
  cash_in_hand: number;

  @IsNotEmpty()
  @IsNumber()
  total: number | null;

  @IsNotEmpty()
  totals: Array<any>;

  @IsOptional()
  submitted_totals?: Array<any>;

  @IsOptional()
  note?: string;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = '',
    rev: string = '',
    opened_at: string = dayjs().format('YYYY-MM-DD'),
    reference: string = '',
    status: string = 'Open',
    closed_at: string | Date = '',
    user: string = '',
    cash_in_hand: number = 0,
    total: number | null = null,
    totals: Array<any> = [],
    submitted_totals: Array<any> = [],
    note: string = '',
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.opened_at = opened_at;
    this.reference = reference;
    this.status = status;
    this.closed_at = closed_at;
    this.user = user;
    this.cash_in_hand = cash_in_hand;
    this.total = total;
    this.totals = totals;
    this.submitted_totals = submitted_totals;
    this.note = note;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o: any) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
