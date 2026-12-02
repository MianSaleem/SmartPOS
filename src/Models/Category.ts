import { IsArray, IsBoolean, IsDateString, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';
import { SubCategory } from './SubCategory';

export class Category {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 30)
  name: string;

  @IsOptional()
  @Length(1, 20)
  code: string;

  @IsBoolean()
  active: Boolean;

  @IsOptional()
  @IsArray()
  subcategories?: Array<SubCategory> | null;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    name: string = null,
    code: string = null,
    active: Boolean = false,
    subcategories: Array<SubCategory> = [],
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.name = name;
    this.code = code;
    this.active = active;
    this.subcategories = subcategories;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
