import { IsBoolean, IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

export class Printer {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 25)
  name: string;

  @IsNotEmpty()
  @IsIn(['Network', 'Shared', 'File'])
  type: string;

  @IsOptional()
  ip_address: string;

  @IsOptional()
  port: number;

  @IsOptional()
  shared_path: string;

  @IsOptional()
  file_path: string;

  @IsOptional()
  codepage: string;

  @IsOptional()
  encoding: string;

  @IsBoolean()
  order: Boolean;

  @IsBoolean()
  receipt: Boolean;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = null,
    rev: string = null,
    name: string = null,
    type: string = 'Shared',
    ip_address: string = null,
    port: number = 9100,
    shared_path: string = null,
    codepage: string = null,
    encoding: string = null,
    order: Boolean = true,
    receipt: Boolean = true,
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString(),
    file_path: string = null
  ) {
    this.file_path = file_path;
    this.id = id;
    this.rev = rev;
    this.name = name;
    this.type = type;
    this.ip_address = ip_address;
    this.port = port;
    this.shared_path = shared_path;
    this.codepage = codepage;
    this.encoding = encoding;
    this.order = order;
    this.receipt = receipt;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
