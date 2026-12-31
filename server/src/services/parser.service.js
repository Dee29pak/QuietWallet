import { readRows, StatementError } from "./statementReader.service.js";

// "Withdrawal Amt." -> "withdrawalamt": makes column names easy to compare
const norm = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const clean = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();

const MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

/* ---------- 1. Small helpers ---------- */

// "1,23,456.78", "₹ 450", "(450.00)", "-450" -> a number, or null if it isn't one
export function parseAmount(value) {
  let s = String(value ?? "").trim();
  if (!s) return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith("-")) negative = true;
  s = s.replace(/[^0-9.]/g, "");
  if (!s || s === ".") return null;
  const n = parseFloat(s);
  if (Number.isNaN(n)) return null;
  return negative ? -n : n;
}

// Day-first dates (the Indian way) -> a Date at midnight UTC, or null
export function parseDate(value) {
  const s = String(value ?? "").trim();

  // Excel stores dates as a count of days since 1899-12-30 (e.g. 46000)
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
  }

  let day, month, year;
  let m;

  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/))) {
    [year, month, day] = [m[1], m[2], m[3]].map(Number); //2026-12-30
  } else if (
    (m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4}|\d{2})(?!\d)/))
  ) {
    [day, month, year] = [m[1], m[2], m[3]].map(Number); // 30/12/26, 30-12-2026
  } else if (
    (m = s.match(
      /^(\d{1,2})[\s\-/]([A-Za-z]{3,9})[\s\-/,]+(\d{4}|\d{2})(?!\d)/,
    ))
  ) {
    day = Number(m[1]); // 01 Dec 2026, 01-Dec-26
    month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    year = Number(m[3]);
  } else {
    return null;
  }

  if (year < 100) year += 2000;
  if (!month || !day) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  // Reject impossible dates such as 31/02
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

function readType(value) {
  const v = String(value ?? "")
    .trim()
    .toUpperCase();
  if (["DR", "D", "DEBIT", "WITHDRAWAL"].includes(v)) return "debit";
  if (["CR", "C", "CREDIT", "DEPOSIT"].includes(v)) return "credit";
  return null;
}

/* ---------- 2. Finding the columns ---------- */
function findColumns(cells) {
  const names = cells.map(norm);
  const find = (...tests) => {
    for (const test of tests) {
      const i = names.findIndex((n) => n && test.test(n));
      if (i !== -1) return i;
    }
    return -1;
  };

  return {
    date: find(
      /^(txn|trans|transaction|tran|posting)?date$/,
      /^value(date|dt)$/,
    ),
    description: find(/narration|description|particulars|remarks|details/),
    debit: find(/withdrawal|^debit|^dr$|^dramount/),
    credit: find(/deposit|^credit|^cr$|^cramount/),
    amount: find(/^(transaction)?amount(inr)?$/),
    indicator: find(/^(drcr|crdr|transactiontype|type)$/),
    balance: find(/balance|^bal$/),
  };
}

// The heading row is the first row that has a date, a description and money columns
function findHeader(rows) {
  for (let i = 0; i < Math.min(rows.length, 80); i++) {
    const cols = findColumns(rows[i]);
    const hasMoney =
      (cols.debit !== -1 && cols.credit !== -1) || cols.amount !== -1;
    if (cols.date !== -1 && cols.description !== -1 && hasMoney) {
      return { index: i, cols };
    }
  }
  return null;
}

/* ---------- 3. The main function ---------- */
export async function parseStatement(input, options = {}) {
  const { sheets, format } = await readRows(input, options);

  // Use the first sheet that has a recognisable table of transactions
  let rows = null;
  let header = null;
  for (const candidate of sheets) {
    const found = findHeader(candidate.map((r) => r.cells));
    if (found) {
      rows = candidate;
      header = found;
      break;
    }
  }
  if (!header) {
    throw new StatementError(
      "NO_HEADER",
      "Could not find the column headings. The file needs a date column, a description column and either Debit/Credit columns or an Amount column.",
    );
  }

  const { index: headerIndex, cols } = header;
  const splitColumns = cols.debit !== -1 && cols.credit !== -1;

  const parsed = [];
  const skipped = [];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const { cells, line } = rows[i];
    const preview = cells.join(" | ").slice(0, 80);

    // Footer lines, summaries and repeated headings have no valid date, so they are skipped here
    const date = parseDate(cells[cols.date]);
    if (!date) {
      skipped.push({ line, reason: "No valid date", preview });
      continue;
    }

    let amount;
    let type;

    if (splitColumns) {
      const debit = parseAmount(cells[cols.debit]);
      const credit = parseAmount(cells[cols.credit]);
      if (debit > 0 && !(credit > 0)) {
        amount = debit;
        type = "debit";
      } else if (credit > 0 && !(debit > 0)) {
        amount = credit;
        type = "credit";
      } else {
        skipped.push({
          line,
          reason: "Could not tell debit from credit",
          preview,
        });
        continue;
      }
    } else {
      const raw = parseAmount(cells[cols.amount]);
      if (raw === null || raw === 0) {
        skipped.push({ line, reason: "No amount", preview });
        continue;
      }
      const flagged =
        cols.indicator !== -1 ? readType(cells[cols.indicator]) : null;
      type = flagged || (raw < 0 ? "debit" : "credit");
      amount = Math.abs(raw);
    }

    parsed.push({
      date,
      description: clean(cells[cols.description]),
      amount: Math.round(amount * 100) / 100,
      type,
      balance: cols.balance !== -1 ? parseAmount(cells[cols.balance]) : null,
      line,
    });
  }

  return {
    rows: parsed,
    skipped,
    meta: {
      format,
      headerLine: rows[headerIndex].line,
      headings: rows[headerIndex].cells,
    },
  };
}
