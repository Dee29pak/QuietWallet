import {Router} from "express";
import {createTransaction, getTransactions} from "../controllers/transaction.controller.js"
import {requireAuth} from "../middleware/auth.js"

const router = Router();

router.use(requireAuth);  // every route in this file needs a valid token

router.post("/", createTransaction);
router.get("/", getTransactions);

export default router;