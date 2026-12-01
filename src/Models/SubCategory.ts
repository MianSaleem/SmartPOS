import { Length, IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class SubCategory {
  @IsNotEmpty()
  @IsString()
  @Length(2, 40)
  name: string;

  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  code: string;

  constructor(name: string = null, code: string = null) {
    this.name = name;
    this.code = code;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
