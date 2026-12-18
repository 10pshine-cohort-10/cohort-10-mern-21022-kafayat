import { Router } from "express";

import * as authController from "../controllers/auth.controller";

import { authenticate } from "../middleware/auth.middleware";

import { validateBody } from "../middleware/validate.middleware";

import {
  loginLimiter,
  signupLimiter,
} from "../middleware/rate-limit.middleware";

import {
  signupSchema,
  loginSchema,
} from "../schemas/auth.schema";

const router: Router = Router();

router.post(
  "/signup",
  signupLimiter,
  validateBody(signupSchema),
  authController.signup
);

router.post(
  "/login",
  loginLimiter,
  validateBody(loginSchema),
  authController.login
);

router.post(
  "/logout",
  authController.logout
);

router.get(
  "/me",
  authenticate,
  authController.getMe
);

export default router;