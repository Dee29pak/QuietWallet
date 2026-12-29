import Transaction, {CATEGORIES} from "../models/Transaction.js";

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