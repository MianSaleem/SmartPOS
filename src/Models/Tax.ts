import { IsBoolean, IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Length } from 'class-validator';

export class Tax {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 25)
  name: string;

  @IsOptional()
  @Length(1, 20)
  code: string;

  @IsNotEmpty()
  @IsNumber()
  rate: number;

  @IsNotEmpty()
  @IsString()
  @IsIn(['fixed', 'percentage'])
  type: string;

  @IsBoolean()
  state?: Boolean;

  @IsBoolean()
  same?: Boolean;

  @IsBoolean()
  compound?: Boolean;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    name: string = null,
    code: string = null,
    rate: number = null,
    type: string = null,
    state: Boolean = false,
    same: Boolean = false,
    compound: Boolean = false,
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.name = name;
    this.code = code;
    this.rate = rate;
    this.type = type;
    this.state = state;
    this.same = same;
    this.compound = compound;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
