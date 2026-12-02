import Express from "express";
import {builderHint, listBuilderHints} from "../controllers/builderhint"

const router = Express.Router()

router.get("/hint/builder",listBuilderHints)
router.get("/hint/builder/:id",builderHint)

export default router
