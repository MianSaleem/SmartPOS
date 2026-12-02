import { IsBoolean, IsDateString, IsEmail, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

export class User {
  id?: string;
  rev?: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 50)
  name: string;

  @IsOptional()
  @IsString()
  @Length(10, 20)
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  group?: string;

  @IsNotEmpty()
  @IsString()
  @Length(4, 20)
  username: string;

  @IsOptional()
  @IsString()
  @Length(6, 100)
  password?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsBoolean()
  admin?: boolean;

  @IsOptional()
  @IsBoolean()
  manager?: boolean;

  @IsOptional()
  @IsDateString()
  created_at?: string;

  @IsOptional()
  @IsDateString()
  updated_at?: string;

  constructor(user: Partial<User> = {}) {
    this.active = false;
    this.admin = false;
    this.manager = false;
    this.created_at = new Date().toISOString();
    this.updated_at = new Date().toISOString();

    Object.assign(this, user);
  }

  fromObject(o: Partial<User>): void {
    Object.assign(this, o);
  }
}
