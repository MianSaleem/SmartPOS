import { IsBoolean, IsDateString, IsEmail, IsIn, IsNotEmpty, IsOptional, Length } from 'class-validator';

export class Setting {
  id?: string;
  rev?: string;

  @IsOptional()
  logo?: string;

  @IsNotEmpty()
  @Length(2, 55)
  company: string;

  @IsOptional()
  payment_methods: Array<string>;

  @IsOptional()
  @Length(1, 30)
  company_no: string;

  @IsOptional()
  tax_number: string;

  @IsOptional()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @Length(6, 55)
  phone: string;

  @IsOptional()
  @Length(10, 190)
  address: string;

  @IsNotEmpty()
  @IsIn(['dark', 'light'])
  theme: string;

  @IsBoolean()
  rtl: Boolean;

  @IsNotEmpty()
  locale: string;

  @IsNotEmpty()
  default_category: string;

  @IsNotEmpty()
  default_customer: string;

  @IsOptional()
  default_order_tax: string;

  @IsOptional()
  rounding: string;

  @IsBoolean()
  overselling: string;

  @IsOptional()
  pin_code: string;

  @IsNotEmpty()
  pos_item_grid: string;

  @IsNotEmpty()
  after_sale_page: string;

  @IsNotEmpty()
  rows_per_page: string;

  @IsBoolean()
  auto_print: string;

  @IsNotEmpty()
  date_format: string;

  @IsOptional()
  barcode_type: string;

  @IsOptional()
  barcode_chars: string;

  @IsOptional()
  barcode_item_start: string;

  @IsOptional()
  barcode_item_length: string;

  @IsOptional()
  barcode_price_start: string;

  @IsOptional()
  barcode_price_length: string;

  @IsOptional()
  @IsIn([10, 100, 1000])
  barcode_price_divide_by: string;

  @IsOptional()
  barcode_weight_start: string;

  @IsOptional()
  barcode_weight_length: string;

  @IsOptional()
  @IsIn([10, 100, 1000])
  barcode_weight_divide_by: string;

  @IsOptional()
  currency_code: string;

  // How the currency is shown next to amounts: its symbol (e.g. $) or its code (e.g. USD).
  @IsOptional()
  @IsIn(['symbol', 'code'])
  currency_display?: string = 'symbol';

  @IsNotEmpty()
  number_format: string;

  @IsOptional()
  decimal_points: string;

  @IsOptional()
  quantity_decimal_points: string;

  @IsOptional()
  receipt_header: string;

  @IsNotEmpty()
  default_receipt: string;

  @IsOptional()
  header_image: string;

  @IsOptional()
  receipt_footer: string;

  @IsBoolean()
  notifications: Boolean;

  @IsBoolean()
  shortcuts: Boolean;

  @IsOptional()
  state?: string;

  @IsOptional()
  country?: string;

  @IsOptional()
  drive_access_token?: string;

  // Format of user-facing reference numbers (sales, purchases, expenses, payments, keepings):
  // 'ulid', 'sequence' (00001, 00002...) or 'random'. Defaults to 'ulid' when not set.
  @IsOptional()
  @IsIn(['ulid', 'sequence', 'random'])
  reference_format?: string = 'ulid';

  // Number of digits (5-8) for random reference numbers; only used when reference_format is 'random'.
  @IsOptional()
  @IsIn(['5', '6', '7', '8'])
  reference_random_digits?: string = '6';

  // Google OAuth "Desktop app" client, supplied by the user for Drive backups
  @IsOptional()
  drive_client_id?: string = null;

  @IsOptional()
  drive_client_secret?: string = null;

  @IsDateString()
  created_at?: string;

  @IsDateString()
  updated_at?: string;

  constructor(
    id: string = 'app_settings',
    rev: string = null,
    logo: string = null,
    company: string = null,
    company_no: string = null,
    email: string = null,
    phone: string = null,
    address: string = null,
    theme: string = null,
    rtl: Boolean = false,
    default_category: string = null,
    default_customer: string = null,
    default_order_tax: string = null,
    rounding: string = null,
    overselling: string = null,
    payment_methods: Array<string> = [],
    pin_code: string = null,
    pos_item_grid: string = null,
    after_sale_page: string = null,
    rows_per_page: string = null,
    auto_print: string = null,
    date_format: string = null,
    barcode_type: string = null,
    barcode_chars: string = null,
    barcode_item_length: string = null,
    barcode_price_start: string = null,
    barcode_price_length: string = null,
    barcode_price_divide_by: string = null,
    barcode_weight_start: string = null,
    barcode_weight_length: string = null,
    barcode_weight_divide_by: string = null,
    currency_code: string = null,
    currency_display: string = 'symbol',
    number_format: string = null,
    decimal_points: string = null,
    quantity_decimal_points: string = null,
    notifications: Boolean = false,
    shortcuts: Boolean = false,
    state: string = null,
    country: string = null,
    drive_access_token: string = null,
    default_receipt: string = 'receipt',
    header_image: string = null,
    created_at: string = new Date().toISOString(),
    updated_at: string = new Date().toISOString()
  ) {
    this.id = id;
    this.rev = rev;
    this.logo = logo;
    this.company = company;
    this.company_no = company_no;
    this.email = email;
    this.phone = phone;
    this.address = address;
    this.theme = theme;
    this.rtl = rtl;
    this.default_category = default_category;
    this.default_customer = default_customer;
    this.default_order_tax = default_order_tax;
    this.rounding = rounding;
    this.overselling = overselling;
    this.payment_methods = payment_methods;
    this.pin_code = pin_code;
    this.pos_item_grid = pos_item_grid;
    this.after_sale_page = after_sale_page;
    this.rows_per_page = rows_per_page;
    this.auto_print = auto_print;
    this.date_format = date_format;
    this.barcode_type = barcode_type;
    this.barcode_chars = barcode_chars;
    this.barcode_item_length = barcode_item_length;
    this.barcode_price_start = barcode_price_start;
    this.barcode_price_length = barcode_price_length;
    this.barcode_price_divide_by = barcode_price_divide_by;
    this.barcode_weight_start = barcode_weight_start;
    this.barcode_weight_length = barcode_weight_length;
    this.barcode_weight_divide_by = barcode_weight_divide_by;
    this.currency_code = currency_code;
    this.currency_display = currency_display;
    this.number_format = number_format;
    this.decimal_points = decimal_points;
    this.quantity_decimal_points = quantity_decimal_points;
    this.notifications = notifications;
    this.shortcuts = shortcuts;
    this.state = state;
    this.country = country;
    this.drive_access_token = drive_access_token;
    this.default_receipt = default_receipt;
    this.header_image = header_image;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }

  fromObject(o) {
    Object.keys(o).map(k => {
      this[k] = o[k];
    });
  }
}
