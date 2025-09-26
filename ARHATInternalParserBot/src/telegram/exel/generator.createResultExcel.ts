import * as XLSX from 'xlsx';
import { ResultRowTest } from './exel.types';
import * as fs from 'fs';
import * as path from 'path';

export function createResultExcelBuffer(rows: ResultRowTest[]): string {
  const headers = [
    'кат.номер',
    'кол-во',
    'лучшая цена',
    'сумма',
    'лучший поставщик',
    'sklad',
    'seltex',
    'solid-t',
    'imachinery',
    '74Part',
    // 'b2b.ixora-auto',
    'pcagroup',
    'camsparts',
    'voltag',
    'dv-pt',
    'istk-deutz',
    'shtern',
  ];
  console.log(rows);

  const data = rows.map((row) => [
    row.name,
    row.kalichestvo,
    row.luchshayaCena,
    row.summa,
    row.luchshiyPostavshik === 'SeventyFour'
      ? '74Part'
      : row.luchshiyPostavshik,
    formatSuppliers(row.sklad),
    formatSuppliers(row.seltex),
    formatSuppliers(row['solid-t']),
    formatSuppliers(row.imachinery),
    formatSuppliers(row.sevenFour),
    // formatSuppliers(row['b2b.ixora-auto']),
    formatSuppliers(row.pcagroup),
    formatSuppliers(row['camsparts']),
    formatSuppliers(row.voltag),
    formatSuppliers(row.dvpt),
    formatSuppliers(row['istk-deutz']),
    formatSuppliers(row.shtern),
  ]);

  const sheetData = [headers, ...data];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

  // ✅ Auto column width calculation
  const columnWidths = headers.map((_, colIndex) => {
    const colValues = sheetData.map((row) => row[colIndex] ?? '');
    const maxLength = Math.max(
      ...colValues.map((val) => val.toString().length),
    );
    return { wch: maxLength + 2 }; // +2 for padding
  });
  worksheet['!cols'] = columnWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

  const outputDir = path.join(__dirname, '..', '..', 'exports');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
  }

  const filePath = path.join(outputDir, `report-${Date.now()}.xlsx`);
  XLSX.writeFile(workbook, filePath);

  return filePath;
}

function formatSuppliers(value: any): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return '';
    // If array contains objects with price and brand
    if (typeof value[0] === 'object' && value[0] !== null) {
      // Map each entry to "brand: price" or just "price" if brand missing
      return value
        .map((entry) => {
          const brand = entry.brand ? `${entry.brand}` : 'NoBrand';
          const price = entry.price ?? '-';
          return `${brand}: ${price}₽`;
        })
        .join(' || ');
    }
    // If array of primitives like [price, brand] (e.g. for sklad)
    if (value.length === 2) {
      return value.join(', ');
    }
    return String(value);
  }
  return String(value ?? '');
}
