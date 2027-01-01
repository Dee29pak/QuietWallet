import crypto from "node:crypto";

// Makes a short, stable "fingerprint" for one transaction row
function makeHash(userId, row, occurrence) {
    const key = [
        String(userId),
        row.date.toISOString().slice(0, 10),
        row.type,
        row.amount.toFixed(2),
        row.balance === null || row.balance === undefined ? "" : row.balance.toFixed(2),
        row.description.toLowerCase().replace(/\s+/g, " ").trim(),
        occurrence,
    ].join("|");

    return crypto.createHash("sha256").update(key).digest("hex");
}

// Adds a `hash` to every parsed row.
// Identical-looking rows in the same file (two Rs 20 chai payments on one day) get
// occurrence numbers 1, 2, 3... so each one still gets its own fingerprint.

export function addHashes(userId, rows) {
    const seen = new Map();
    return rows.map((row) => {
        const signature = [
            row.date.toISOString().slice(0, 10),
            row.type,
            row.amount.toFixed(2),
            row.balance ?? "",
            row.description.toLowerCase().replace(/\s+/g, " ").trim(),
        ].join("|");
        const occurrence = (seen.get(signature) || 0) + 1;
        seen.set(signature, occurrence);
        
        return {...row, hash: makeHash(userId, row, occurrence)};
    })
}









