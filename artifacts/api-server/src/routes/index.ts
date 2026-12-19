import { Router, type IRouter } from "express";
import healthRouter from "./health";
import publicRouter from "./public";
import authRouter from "./auth";
import adminRouter from "./admin";
import seoRouter from "./seo";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(authRouter);
router.use(adminRouter);
router.use(seoRouter);

export default router;
