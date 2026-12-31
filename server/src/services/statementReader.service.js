// This opens a file (CSV, Excel, or locked Excel) and turns it into plain rows of cells.

import { parse } from "csv-parse/sync";
import * as XLSX from "xlsx";
import officeCrypto from "officecrypto-tool";

export class StatementError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// The first bytes of a file say what it really is, whatever its name says
const ZIP = [0x50, 0x4b, 0x03, 0x04]; // .xlsx
const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]; // .xls, or ANY password-protected Excel file
const startsWith = (buffer, signature) =>
  signature.every((byte, i) => buffer[i] === byte);

// Banks use commas, tabs, semicolons or pipes. Pick the one used most.
function detectDelimiter(text) {
  const sample = text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .slice(0, 30)
    .join("\n");
  let best = ",";
  let bestCount = -1;
  for (const d of [",", "\t", ";", "|"]) {
    const count = sample.split(d).length - 1;
    if (count > bestCount) {
      best = d;
      bestCount = count;
    }
  }
  return best;
}

function readCsv(buffer) {
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  const records = parse(text, {
    delimiter: detectDelimiter(text),
    relax_column_count: true,
    relax_quotes: true,
    skip_empty_lines: true,
    skip_records_with_error: true,
    trim: true,
    info: true,
  });
  return records.map((r) => ({ cells: r.record, line: r.info.lines }));
}

// One spreadsheet cell -> plain text. Excel dates arrive as day-count numbers (parser handles them)
function cellToText(cell) {
  if (!cell || cell.v === undefined || cell.v === null) return "";
  if (cell.t === "n") return String(cell.v);
  return String(cell.v).trim();
}

function sheetToRows(sheet) {
  const range = XLSX.utils.decode_range(sheet["!ref"]);
  const rows = [];
  for (let r = range.s.r; r <= range.e.r; r++) {
    const cells = [];
    for (let c = range.s.c; c <= range.e.c; c++) {
      cells.push(cellToText(sheet[XLSX.utils.encode_cell({ r, c })]));
    }
    if (cells.some((text) => text !== "")) rows.push({ cells, line: r + 1 });
  }
  return rows;
}

// A workbook can have several sheets (a summary and the transactions), so return them all
function readWorkbook(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  return workbook.SheetNames.map((name) => workbook.Sheets[name])
    .filter((sheet) => sheet && sheet["!ref"])
    .map(sheetToRows)
    .filter((rows) => rows.length > 0);
}

export async function readRows(input, { password } = {}) {
  let buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);

  if (buffer.subarray(0, 4).toString("latin1") === "%PDF") {
    throw new StatementError(
      "PDF_NOT_SUPPORTED",
      "PDF statements are not supported yet. Please upload the Excel or CSV version.",
    );
  }

  const looksLikeExcel = startsWith(buffer, ZIP) || startsWith(buffer, OLE);

  if (looksLikeExcel) {
    if (officeCrypto.isEncrypted(buffer)) {
      if (!password) {
        throw new StatementError(
          "PASSWORD_REQUIRED",
          "This file is password-protected. Please enter its password.",
        );
      }
      try {
        buffer = await officeCrypto.decrypt(buffer, { password });
      } catch {
        throw new StatementError(
          "WRONG_PASSWORD",
          "That password did not open the file. Please check it and try again.",
        );
      }
    }
    const sheets = readWorkbook(buffer);
    if (sheets.length === 0)
      throw new StatementError("EMPTY_FILE", "The file has no date in it.");
    return { sheets, format: startsWith(buffer, ZIP) ? "xlsx" : "xls" };
  }

  // Not a PDF or Excel file, so it must be text. A zero byte means it is some other binary file.
  if (buffer.includes(0)) {
    throw new StatementError(
      "UNSUPPORTED_FILE",
      "This does not look like a CSV or Excel file.",
    );
  }
  const rows = readCsv(buffer);
  if (rows.length === 0)
    throw new StatementError("EMPTY_FILE", "The file has no data in it.");
  return { sheets: [rows], format: "csv" };
}
