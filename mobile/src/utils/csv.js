/** CSV export helper for the "Export Transactions" action. */

const COLUMNS = ['Date', 'Title', 'Category', 'Type', 'Amount'];

function escapeCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Build a CSV document for the given transactions. */
export function transactionsToCsv(transactions = []) {
  const rows = [COLUMNS.join(',')];
  transactions.forEach((transaction) => {
    rows.push(
      [
        transaction.date ? String(transaction.date).replace('T', ' ').slice(0, 19) : '',
        transaction.title,
        transaction.category,
        transaction.type,
        Number(transaction.amount).toFixed(2),
      ]
        .map(escapeCell)
        .join(','),
    );
  });
  return rows.join('\n');
}

/** Suggested file name, e.g. `spentra-transactions-2026-10-24.csv`. */
export function csvFileName(reference = new Date()) {
  const month = String(reference.getMonth() + 1).padStart(2, '0');
  const day = String(reference.getDate()).padStart(2, '0');
  return `spentra-transactions-${reference.getFullYear()}-${month}-${day}.csv`;
}
