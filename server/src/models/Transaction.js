import mongoose from "mongoose";

export const CATEGORIES = [
    "food",
    "transport",
    "shopping",
    "utilities",
    "health",
    "entertainment",
    "investment",
    "income",
    "other",
    "uncategorized",
];

const transactionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0,
    },
    type: {
        type: String,
        enum: ["debit", "credit"],
        required: true,
    },
    category: {
        type: String,
        enum: CATEGORIES,
        default: "uncategorized",
    },
    merchant: {
        // Parsed from bank statement or entered manually
        type: String,
        trim: true,
        default: "",
    },
    description: {
        // Raw text from bank statement
        type: String,
        trim: true,
        default: "",
    },
    date: {
        type: Date,
        required: true,
    },
    isAnomaly: {
        type: Boolean,
        default: false,
    },
    needsReview: {
        type: Boolean,
        default: false,
    },
    source: {
        type: String,
        enum: ["manual", "csv", "excel", "pdf"],
        default: "manual",
    },
    importBatchId: {
        // Groups transactions from same upload. Enables undo-import.
        type: String,
        default: null,
    },
    hash: {
        type: String, // fingerprint, only set on imported rows
    }
}, {timestamps: true});


// Speeds up "this user's transactions, newest first"
transactionSchema.index({userId: 1, date: -1});

// Speeds up "this user's food transactions, newest first"
transactionSchema.index({userId: 1, category: 1, date: -1});

// The same fingerprint can't be saved twice for one user.
// "partial" means only rows that HAVE a hash are checked, so manual entries are unaffected.
transactionSchema.index(
    {userId: 1, hash: 1},
    {unique: true, partialFilterExpression: {hash: {$type: "string"}}}
);

export default mongoose.model("Transaction", transactionSchema);
