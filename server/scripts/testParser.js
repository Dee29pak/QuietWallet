import fs from "node:fs";
import { parseStatement } from "../src/services/parser.service.js";

const file = process.argv[2];
if (!file) {
  console.log("Usage: node scripts/testParser.js samples/statement.xlsx");
  process.exit(1);
}

// Walks the rows in date order and checks: previous balance +/- amount = next balance
function checkBalances(rows) {
  const withBalance = rows.filter((r) => r.balance !== null);
  if (withBalance.length < 2) return null;

  const first = withBalance[0].date;
  const last = withBalance[withBalance.length - 1].date;
  const ordered = first <= last ? withBalance : [...withBalance].reverse();

  let mismatches = 0;
  for (let i = 1; i < ordered.length; i++) {
    const change =
      ordered[i].type === "credit" ? ordered[i].amount : -ordered[i].amount;
    if (Math.abs(ordered[i - 1].balance + change - ordered[i].balance) > 0.01)
      mismatches++;
  }
  return { checked: ordered.length - 1, mismatches };
}

try {
  const { rows, skipped, meta } = await parseStatement(fs.readFileSync(file), {
    password: process.env.STATEMENT_PASSWORD,
  });

  console.log("File type: ", meta.format);
  console.log("Headings found on Line: ", meta.headerLine);
  console.log("Headings: ", meta.headings.join(" | "));
  console.log(`Rows parsed: ${rows.length}  Skipped: ${skipped.length}`);

  const sum = (type) =>
    rows
      .filter((r) => r.type === type)
      .reduce((total, r) => total + r.amount, 0);
  console.log("Total debits : ", sum("debit").toFixed(2));
  console.log("Total credits : ", sum("credit").toFixed(2));

  const balanceCheck = checkBalances(rows);
  if (balanceCheck) {
    console.log(
      `Balance check: ${balanceCheck.checked - balanceCheck.mismatches} of ${balanceCheck.checked} rows add up`,
    );
  }

  const show = (r) => ({
    date: r.date.toISOString().slice(0, 10),
    description: r.description.slice(0, 45),
    amount: r.amount,
    type: r.type,
    balance: r.balance,
  });
  console.log("\nFirst 8 rows: ");
  console.table(rows.slice(0, 8).map(show));
  console.log("Last 3 rows: ");
  console.table(rows.slice(-3).map(show));

  if (skipped.length) {
    console.log("\nFirst skipped lines: ");
    console.table(skipped.slice(0, 10));
  }
} catch (err) {
  console.error("Parser failed: ", err.code || "", err.message);
}
