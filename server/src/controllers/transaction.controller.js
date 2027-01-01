import crypto from "node:crypto";
import Transaction, {CATEGORIES} from "../models/Transaction.js";
import { parseStatement } from "../services/parser.service.js";
import { StatementError } from "../services/statementReader.service.js";
import { addHashes } from "../utils/hash.js"

export async function createTransaction(req, res) {
    try {
        const {amount, type, category, merchant, description, date} = req.body;

        const amountNum = Number(amount);
        if(!Number.isFinite(amountNum) || amountNum <= 0) {
            return res.status(400).json({message: "Amount must be a number greater than 0"});
        }
        if(!["debit", "credit"].includes(type)) {
            return res.status(400).json({message: "Type must be 'debit' or 'credit'"});
        }
        if(category && !CATEGORIES.includes(category)) {
            return res.status(400).json({message: `Category must be one of: ${CATEGORIES.join(", ")}`});
        }

        const dateObj = new Date(date);
        if(!date || Number.isNaN(dateObj.getTime())) {
            return res.status(400).json({message: "A valid date is required (e.g 2026-12-20)"});
        }

        const transaction = await Transaction.create({
            userId: req.user._id,   // from the auth middleware, never from the request body
            amount: amountNum,
            type,
            category,
            merchant,
            description,
            date: dateObj,
            source: "manual",
        });

        res.status(201).json({transaction});
    } catch (err) {
        console.error("Create transaction error: ", err.message);
        res.status(500).json({message: "Something went wrong"})
    }
}

export async function getTransactions(req, res) {
    try {
        const {month, category} = req.query;

        // Always start by limiting to the logged-in user's rows
        const filter = {userId: req.user._id};

        if(category){
            if(!CATEGORIES.includes(category)) {
                return res.status(400).json({message: "Unknown category"});
            }
            filter.category = category;
        }

        if(month) {
            // month looks like 2026-12
            if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
                return res.status(400).json({message: "Month must look like 2026-12"});
            }
            const [year, mon] = month.split("-").map(Number);
            const start = new Date(Date.UTC(year, mon - 1, 1));  // first moment of the month
            const end = new Date(Date.UTC(year, mon, 1));  // first moment of next month
            filter.date = {$gte: start, $lt: end};
        }

        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 200);

        const [transactions, total] = await Promise.all([
            Transaction.find(filter)
            .sort({date: -1, _id: -1})
            .skip((page - 1) * limit)
            .limit(limit),
            Transaction.countDocuments(filter),
        ]);

        res.json({transactions, total, page, pages: Math.ceil(total / limit)});
    } catch (err) {
        console.error("Get transactions error: ", err.message);
        res.status(500).json({message: "Something went wrong"});
    }
}

/* ---------- Import a bank statement ---------- */
export async function importTransactions(req, res) {
    if(!req.file) {
        return res.status(400).json({code: "NO_FILE", message: "Please choose a file to upload."});
    }

    try {
        // Parser does the reading. The password (if any) is used once, then forgotten.
        const {rows, skipped, meta} = await parseStatement(req.file.buffer, {
            password: req.body.password || undefined,
        });

        if(rows.length === 0) {
            return res.status(422).json({code: "NO_TRANSACTIONS", message: "No transactions were found in that file."});
        }
        if(rows.length > 20000) {
            return res.status(422).json({code: "TOO_MANY_ROWS", message: "That file has too many rows. Please upload a shorter period."});
        }

        const userId = req.user._id;

        // 1. Fingerprint every row
        const hashed = addHashes(userId, rows);

        // 2. Ask the database which fingerprints this user already has
        const existing = await Transaction.find({
            userId,
            hash: {$in: hashed.map((r) => r.hash)},
        })
        .select("hash")
        .lean();
        const known = new Set(existing.map((t) => t.hash));

        // 3. Keep only the new rows
        const fresh = hashed.filter((r) => !known.has(r.hash));

        // 4. Tag them all with one batch id, so the whole import can be undone
        const batchId = crypto.randomUUID();
        const source = meta.format === "csv" ? "csv" : "excel";

        const docs = fresh.map((r) => ({
            userId,
            amount: r.amount,
            type: r.type,
            category: "uncategorized",
            merchant: "",
            description: r.description,
            date: r.date,
            source,
            importBatchId: batchId,
            hash: r.hash,
        }));

        let imported = 0;
        if(docs.length > 0) {
            try {
                const inserted = await Transaction.insertMany(docs, {ordered: false});
                imported = inserted.length;
            } catch (err) {
                // The unique index caught a duplicate that slipped past step 2 (for example a double click).
                if(err.name !== "MongoBulkWriteError" && err.code !== 11000) throw err;
                imported = await Transaction.countDocuments({userId, importBatchId: batchId});
            }
        }

        const times = rows.map((r) => r.date.getTime());

        res.status(imported > 0 ? 201 : 200).json({
            batchId: imported > 0 ? batchId : null,
            imported,
            duplicates: rows.length - imported,  // already in your account
            unreadable: skipped.length, // footer lines, summaries and so on
            firstDate: new Date(Math.min(...times)).toISOString().slice(0, 10),
            lastDate: new Date(Math.max(...times)).toISOString().slice(0, 10),
            format: meta.format,
        })
    } catch (err) {
        if(err instanceof StatementError) {
            return res.status(422).json({code: err.code, message: err.message});
        }
        // Log only the message. Never log the file or the password.
        console.error("Import error: ", err.message);
        res.status(500).json({message: "Something went wrong while importing"});
    }
}

/* ---------- Undo an import ---------- */
export async function undoImport(req, res) {
    try {
        const {batchId} = req.params;
        if(!/^[0-9a-f-]{36}$/i.test(batchId)) {
            return res.status(400).json({message: "That import id is not valid"});
        }

        // userId is in the filter, so nobody can delete another user's import
        const result = await Transaction.deleteMany({userId: req.user._id, importBatchId: batchId});

        if(result.deletedCount === 0) {
            return res.status(404).json({message: "No import found with that id"});
        }
        res.json({deleted: result.deletedCount});
    } catch (err) {
        console.error("Undo import error: ", err. message);
        res.status(500).json({message: "Something went wrong"});
    }
}