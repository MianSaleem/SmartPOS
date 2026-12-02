import { IsArray, IsBoolean, IsDateString, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';
import { SubUnit } from './SubUnit';

export class Unit {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 25)
  name: string;

  @IsOptional()
  @Length(1, 20)
  code: string;

  @IsBoolean()
  active: Boolean;

  @IsNotEmpty()
  @IsArray()
  subunits?: Array<SubUnit>;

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
    subunits: Array<SubUnit> = [],
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.name = name;
    this.code = code;
    this.active = active;
    this.subunits = subunits;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
