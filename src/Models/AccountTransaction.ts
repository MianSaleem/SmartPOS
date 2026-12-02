import { _transaction } from '@app/Stores/Transaction';
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, validate } from 'class-validator';
import { ulid } from 'ulid';

export class Account {
  id: string;
  balance: number;

  constructor({ id = null, balance = 0 } = {}) {
    this.id = id || ulid();
    this.balance = Number(balance);
  }

  async deposit(amount: number, model: string, model_id: string, details: string = '') {
    let credit = amount;
    this.balance += credit;
    let trans = new Transaction({ account: this.id, credit, debit: 0, balance: this.balance, model, model_id, details });
    await trans.save();
    return this;
  }

  async withdraw(amount: number, model: string, model_id: string, details: string = '') {
    let debit = amount;
    // if (debit > this.balance) return 'Insufficient funds';

    this.balance -= debit;
    let trans = new Transaction({ account: this.id, debit, credit: 0, balance: this.balance, model, model_id, details });
    await trans.save();
    return this;
  }

  async destroy() {
    let data = await _transaction.$all(this.id);
    for await (const transaction of data.transactions) {
      await _transaction.$delete(transaction);
    }
    return true;
  }
}

export class Transaction {
  @IsNotEmpty()
  account: string;

  @IsNotEmpty()
  @IsDateString()
  date: string;

  @IsNotEmpty()
  @IsNumber()
  credit: number;

  @IsNotEmpty()
  @IsNumber()
  debit: number;

  @IsNotEmpty()
  @IsNumber()
  balance: number;

  @IsOptional()
  model: string;

  @IsOptional()
  model_id: string;

  @IsOptional()
  details: string;

  constructor({ account = null, credit = null, debit = null, balance = null, model = null, model_id = null, details = null } = {}) {
    this.date = new Date().toISOString();
    this.account = account;
    this.credit = credit;
    this.debit = debit;
    this.balance = balance;
    this.model = model;
    this.model_id = model_id;
    this.details = details;
  }

  async save() {
    await validate(this).then(errors => {
      if (errors.length > 0) {
        throw new Error(errors.join('\n'));
      }
    });
    try {
      let res = await _transaction.$create(this);
      if (res.id) {
        return this;
      }
      return false;
    } catch (e) {
      throw new Error(e.message || e.toString());
    }
  }
}
