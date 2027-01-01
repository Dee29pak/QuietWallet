import {Router} from "express";
import {createTransaction, getTransactions, importTransactions, undoImport} from "../controllers/transaction.controller.js"
import {requireAuth} from "../middleware/auth.js"
import { uploadStatement } from "../middleware/upload.js";

const router = Router();

router.use(requireAuth);  // every route in this file needs a valid token

router.post("/", createTransaction);
router.get("/", getTransactions);

router.post("/import", uploadStatement, importTransactions);
router.delete("/import/:batchId", undoImport);

export default router;