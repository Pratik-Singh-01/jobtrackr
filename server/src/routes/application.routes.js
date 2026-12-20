import { Router } from 'express';
import * as ctrl from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
  idParamSchema,
} from '../validators/application.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', asyncHandler(ctrl.getStats));

router
  .route('/')
  .get(validate(listQuerySchema, 'query'), asyncHandler(ctrl.listApplications))
  .post(validate(createApplicationSchema), asyncHandler(ctrl.createApplication));

router
  .route('/:id')
  .all(validate(idParamSchema, 'params'))
  .get(asyncHandler(ctrl.getApplication))
  .patch(validate(updateApplicationSchema), asyncHandler(ctrl.updateApplication))
  .delete(asyncHandler(ctrl.deleteApplication));

export default router;
