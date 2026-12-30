import { Router } from "express";

import * as noteController from "../controllers/note.controller";

import { authenticate } from "../middleware/auth.middleware";

import {
  requireExpectedAccount,
} from "../middleware/expected-account.middleware";

import {
  validateBody,
} from "../middleware/validate.middleware";

import {
  createNoteSchema,
  updateNoteSchema,
  deleteNoteSchema,
} from "../schemas/note.schema";

const router: Router = Router();

router.use(authenticate);
router.use(requireExpectedAccount);

router.post(
  "/",
  validateBody(createNoteSchema),
  noteController.createNote
);

router.get("/", noteController.getNotes);

router.get("/:id", noteController.getNoteById);

router.put(
  "/:id",
  validateBody(updateNoteSchema),
  noteController.updateNote
);

router.delete("/:id", validateBody(deleteNoteSchema), noteController.deleteNote);

export default router;
