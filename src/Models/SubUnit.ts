import { IsIn, IsNotEmpty, IsNumberString, IsOptional, IsString, Length } from 'class-validator';

export class SubUnit {
  @IsNotEmpty()
  @IsString()
  @Length(2, 25)
  name: string;

  @IsOptional()
  @Length(1, 20)
  code: string;

  @IsNotEmpty()
  @IsNumberString()
  conversion_value: number;

  @IsNotEmpty()
  @IsIn(['+', '-', '/', '*'])
  conversion_operator: string;

  constructor(name: string = null, code: string = null, conversion_value: number = null, conversion_operator: string = null) {
    this.name = name;
    this.code = code;
    this.conversion_value = conversion_value;
    this.conversion_operator = conversion_operator;
  }
}
