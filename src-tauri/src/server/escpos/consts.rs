/**
 * ESC/POS Commands (Constants)
 */

pub const EOL: &str = "\n";
pub const ESC: &[u8] = b"\x1b";

// const NUL: &[u8] = b"\x00";
// const LF: &[u8]  = b"\x0a";
// const FS: &[u8]  = b"\x1c";
// const FF: &[u8]  = b"\x0c";
// const GS: &[u8]  = b"\x1d";
// const DLE: &[u8] = b"\x10";
// const EOT: &[u8] = b"\x04";

/**
 * [`FEED_CONTROL_SEQUENCES` Feed control sequences]
 */
// .FEED_CONTROL_SEQUENCES
pub const CTL_LF: &[u8] = b"\x0a"; // Print and line feed
pub const CTL_FF: &[u8] = b"\x0c"; // Form feed
pub const CTL_CR: &[u8] = b"\x0d"; // Carriage return
pub const CTL_HT: &[u8] = b"\x09"; // Horizontal tab
pub const CTL_VT: &[u8] = b"\x0b"; // Vertical tab

// .LINE_SPACING
pub const LS_DEFAULT: &[u8] = b"\x1b\x32";
pub const LS_SET: &[u8] = b"\x1b\x33";

/**
 * [`HARDWARE` Printer hardware]
 */
// .HARDWARE
pub const HW_INIT: &[u8] = b"\x1b\x40"; // Clear data in buffer and reset modes
pub const HW_SELECT: &[u8] = b"\x1b\x3d\x01"; // Printer select
pub const HW_RESET: &[u8] = b"\x1b\x3f\x0a\x00"; // Reset printer hardware

/**
 * [`CASH_DRAWER` Cash Drawer]
 */
// .CASH_DRAWER
pub const CD_KICK_2: &[u8] = b"\x1b\x70\x00"; // Sends a pulse to pin 2 []
pub const CD_KICK_5: &[u8] = b"\x1b\x70\x01"; // Sends a pulse to pin 5 []

/**
 * [`PAPER` Paper]
 */
// .PAPER
pub const PAPER_FULL_CUT: &[u8] = b"\x1d\x56\x00"; // Full cut paper
pub const PAPER_PART_CUT: &[u8] = b"\x1d\x56\x01"; // Partial cut paper
pub const PAPER_CUT_A: &[u8] = b"\x1d\x56\x41"; // Partial cut paper
pub const PAPER_CUT_B: &[u8] = b"\x1d\x56\x42"; // Partial cut paper

/**
 * [`TEXT_FORMAT` Text format]
 */
// .TEXT_FORMAT
pub const TXT_NORMAL: &[u8] = b"\x1b\x21\x00"; // Normal text
pub const TXT_2HEIGHT: &[u8] = b"\x1b\x21\x10"; // Double height text
pub const TXT_2WIDTH: &[u8] = b"\x1b\x21\x20"; // Double width text
pub const TXT_DOUBLE: &[u8] = b"\x1b\x21\x30"; // Double width text

pub const TXT_UNDERL_OFF: &[u8] = b"\x1b\x2d\x00"; // Underline font OFF
pub const TXT_UNDERL_ON: &[u8] = b"\x1b\x2d\x01"; // Underline font 1-dot ON
pub const TXT_UNDERL2_ON: &[u8] = b"\x1b\x2d\x02"; // Underline font 2-dot ON
pub const TXT_BOLD_OFF: &[u8] = b"\x1b\x45\x00"; // Bold font OFF
pub const TXT_BOLD_ON: &[u8] = b"\x1b\x45\x01"; // Bold font ON

pub const TXT_FONT_A: &[u8] = b"\x1b\x4d\x00"; // Font type A
pub const TXT_FONT_B: &[u8] = b"\x1b\x4d\x01"; // Font type B
pub const TXT_FONT_C: &[u8] = b"\x1b\x4d\x02"; // Font type C

pub const TXT_ALIGN_LT: &[u8] = b"\x1b\x61\x00"; // Left justification
pub const TXT_ALIGN_CT: &[u8] = b"\x1b\x61\x01"; // Centering
pub const TXT_ALIGN_RT: &[u8] = b"\x1b\x61\x02"; // Right justification

/**
 * [`BARCODE_FORMAT` Barcode format]
 */
// .BARCODE_FORMAT
pub const BARCODE_TXT_OFF: &[u8] = b"\x1d\x48\x00"; // HRI barcode chars OFF
pub const BARCODE_TXT_ABV: &[u8] = b"\x1d\x48\x01"; // HRI barcode chars above
pub const BARCODE_TXT_BLW: &[u8] = b"\x1d\x48\x02"; // HRI barcode chars below
pub const BARCODE_TXT_BTH: &[u8] = b"\x1d\x48\x03"; // HRI barcode chars both above and below

pub const BARCODE_FONT_A: &[u8] = b"\x1d\x66\x00"; // Font type A for HRI barcode chars
pub const BARCODE_FONT_B: &[u8] = b"\x1d\x66\x01"; // Font type B for HRI barcode chars

pub const BARCODE_HEIGHT: &[u8] = b"\x1d\x68\x64"; // Barcode Height [1-255]
pub const BARCODE_WIDTH: &[u8] = b"\x1d\x77\x03"; // Barcode Width  [2-6]

pub const BARCODE_UPC_A: &[u8] = b"\x1d\x6b\x00"; // Barcode type UPC-A
pub const BARCODE_UPC_E: &[u8] = b"\x1d\x6b\x01"; // Barcode type UPC-E
pub const BARCODE_EAN13: &[u8] = b"\x1d\x6b\x02"; // Barcode type EAN13
pub const BARCODE_EAN8: &[u8] = b"\x1d\x6b\x03"; // Barcode type EAN8
pub const BARCODE_CODE39: &[u8] = b"\x1d\x6b\x04"; // Barcode type CODE39
pub const BARCODE_ITF: &[u8] = b"\x1d\x6b\x05"; // Barcode type ITF
pub const BARCODE_NW7: &[u8] = b"\x1d\x6b\x06"; // Barcode type NW7

// .CODE2D_FORMAT
pub const TYPE_PDF417: &[u8] = b"\x1dZ\x00"; // = GS + 'Z' + '\x00'
pub const TYPE_DATAMATRIX: &[u8] = b"\x1dZ\x01"; // = GS + 'Z' + '\x01'
pub const TYPE_QR: &[u8] = b"\x1dZ\x02"; // = GS + 'Z' + '\x02'

pub const CODE2D: &[u8] = b"\x1bZ"; // = ESC + 'Z'

pub const QR_LEVEL_L: &[u8] = b"L"; // correct level 7%
pub const QR_LEVEL_M: &[u8] = b"M"; // correct level 15%
pub const QR_LEVEL_Q: &[u8] = b"Q"; // correct level 25%
pub const QR_LEVEL_H: &[u8] = b"H"; // correct level 30%

/**
 * [`IMAGE_FORMAT` Image format]
 */
// .IMAGE_FORMAT
pub const S_RASTER_N: &[u8] = b"\x1d\x76\x30\x00"; // Set raster image normal size
pub const S_RASTER_2W: &[u8] = b"\x1d\x76\x30\x01"; // Set raster image double width
pub const S_RASTER_2H: &[u8] = b"\x1d\x76\x30\x02"; // Set raster image double height
pub const S_RASTER_Q: &[u8] = b"\x1d\x76\x30\x03"; // Set raster image quadruple

// .BITMAP_FORMAT
pub const BITMAP_S8: &[u8] = b"\x1b\x2a\x00"; // 0 : 8 dots single density,102dpi
pub const BITMAP_D8: &[u8] = b"\x1b\x2a\x01"; // 1 : 8 dots double density,203dpi
pub const BITMAP_S24: &[u8] = b"\x1b\x2a\x20"; // 31: 24 dots single density,102dpi
pub const BITMAP_D24: &[u8] = b"\x1b\x2a\x21"; // 32: 24 dots double density,203dpi

// .GSV0_FORMAT
pub const GSV0_NORMAL: &[u8] = b"\x1d\x76\x30\x00";
pub const GSV0_DW: &[u8] = b"\x1d\x76\x30\x01";
pub const GSV0_DH: &[u8] = b"\x1d\x76\x30\x02";
pub const GSV0_DWDH: &[u8] = b"\x1d\x76\x30\x03";

// Text Encoding
pub const TXT_ENC_PC437: &[u8] = b"\x1b\x74\x00"; // PC437 USA
pub const TXT_ENC_KATAKANA: &[u8] = b"\x1b\x74\x01"; // KATAKANA (JAPAN)
pub const TXT_ENC_PC850: &[u8] = b"\x1b\x74\x02"; // PC850 Multilingual
pub const TXT_ENC_PC860: &[u8] = b"\x1b\x74\x03"; // PC860 Portuguese
pub const TXT_ENC_PC863: &[u8] = b"\x1b\x74\x04"; // PC863 Canadian-French
pub const TXT_ENC_PC865: &[u8] = b"\x1b\x74\x05"; // PC865 Nordic
pub const TXT_ENC_KANJI6: &[u8] = b"\x1b\x74\x06"; // One-pass Kanji, Hiragana
pub const TXT_ENC_KANJI7: &[u8] = b"\x1b\x74\x07"; // One-pass Kanji
pub const TXT_ENC_KANJI8: &[u8] = b"\x1b\x74\x08"; // One-pass Kanji
pub const TXT_ENC_PC851: &[u8] = b"\x1b\x74\x0b"; // PC851 Greek
pub const TXT_ENC_PC853: &[u8] = b"\x1b\x74\x0c"; // PC853 Turkish
pub const TXT_ENC_PC857: &[u8] = b"\x1b\x74\x0d"; // PC857 Turkish
pub const TXT_ENC_PC737: &[u8] = b"\x1b\x74\x0e"; // PC737 Greek
pub const TXT_ENC_8859_7: &[u8] = b"\x1b\x74\x0f"; // ISO8859-7 Greek
pub const TXT_ENC_WPC1252: &[u8] = b"\x1b\x74\x10"; // WPC1252
pub const TXT_ENC_PC866: &[u8] = b"\x1b\x74\x11"; // PC866 Cyrillic #2
pub const TXT_ENC_PC852: &[u8] = b"\x1b\x74\x12"; // PC852 Latin2
pub const TXT_ENC_PC858: &[u8] = b"\x1b\x74\x13"; // PC858 Euro
pub const TXT_ENC_KU42: &[u8] = b"\x1b\x74\x14"; // KU42 Thai
pub const TXT_ENC_TIS11: &[u8] = b"\x1b\x74\x15"; // TIS11 Thai
pub const TXT_ENC_TIS18: &[u8] = b"\x1b\x74\x1a"; // TIS18 Thai
pub const TXT_ENC_TCVN3: &[u8] = b"\x1b\x74\x1e"; // TCVN3 Vietnamese
pub const TXT_ENC_TCVN3B: &[u8] = b"\x1b\x74\x1f"; // TCVN3 Vietnamese
pub const TXT_ENC_PC720: &[u8] = b"\x1b\x74\x20"; // PC720 Arabic
pub const TXT_ENC_WPC775: &[u8] = b"\x1b\x74\x21"; // WPC775 Baltic Rim
pub const TXT_ENC_PC855: &[u8] = b"\x1b\x74\x22"; // PC855 Cyrillic
pub const TXT_ENC_PC861: &[u8] = b"\x1b\x74\x23"; // PC861 Icelandic
pub const TXT_ENC_PC862: &[u8] = b"\x1b\x74\x24"; // PC862 Hebrew
pub const TXT_ENC_PC864: &[u8] = b"\x1b\x74\x25"; // PC864 Arabic
pub const TXT_ENC_PC869: &[u8] = b"\x1b\x74\x26"; // PC869 Greek
pub const TXT_ENC_PC936: &[u8] = b"\x1C\x21\x00"; // PC936 GBK(Guobiao Kuozhan)
pub const TXT_ENC_8859_2: &[u8] = b"\x1b\x74\x27"; // ISO8859-2 Latin2
pub const TXT_ENC_8859_9: &[u8] = b"\x1b\x74\x28"; // ISO8859-2 Latin9
pub const TXT_ENC_PC1098: &[u8] = b"\x1b\x74\x29"; // PC1098 Farsi
pub const TXT_ENC_PC1118: &[u8] = b"\x1b\x74\x2a"; // PC1118 Lithuanian
pub const TXT_ENC_PC1119: &[u8] = b"\x1b\x74\x2b"; // PC1119 Lithuanian
pub const TXT_ENC_PC1125: &[u8] = b"\x1b\x74\x2c"; // PC1125 Ukrainian
pub const TXT_ENC_WPC1250: &[u8] = b"\x1b\x74\x2d"; // WPC1250 Latin2
pub const TXT_ENC_WPC1251: &[u8] = b"\x1b\x74\x2e"; // WPC1251 Cyrillic
pub const TXT_ENC_WPC1253: &[u8] = b"\x1b\x74\x2f"; // WPC1253 Greek
pub const TXT_ENC_WPC1254: &[u8] = b"\x1b\x74\x30"; // WPC1254 Turkish
pub const TXT_ENC_WPC1255: &[u8] = b"\x1b\x74\x31"; // WPC1255 Hebrew
pub const TXT_ENC_WPC1256: &[u8] = b"\x1b\x74\x32"; // WPC1256 Arabic
pub const TXT_ENC_WPC1257: &[u8] = b"\x1b\x74\x33"; // WPC1257 Baltic Rim
pub const TXT_ENC_WPC1258: &[u8] = b"\x1b\x74\x34"; // WPC1258 Vietnamese
pub const TXT_ENC_KZ1048: &[u8] = b"\x1b\x74\x35"; // KZ-1048 Kazakhstan
