import Joi from 'joi';

const ymdPattern = /^\d{4}-\d{2}-\d{2}$/;

export const createTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(100).required(),
  description: Joi.string().trim().allow('').max(500).optional(),
  // docs uses categoryId; frontend uses `category` (we accept both in service/controller)
  categoryId: Joi.string().trim().optional(),
  category: Joi.string().trim().optional(),

  timeType: Joi.string().valid('point', 'period', 'fullday').required(),
  startTime: Joi.string().isoDate().required(),
  endTime: Joi.string().isoDate().required(),
  originalEndTime: Joi.string().isoDate().optional(),

  repeatType: Joi.string().valid('daily', 'custom', 'none').required(),
  repeatDates: Joi.array().items(Joi.string().pattern(ymdPattern)).optional(),

  totalPoints: Joi.number().min(1).max(1000).required(),

  evaluationDimensions: Joi.array()
    .min(1)
    .items(
      Joi.object({
        id: Joi.string().trim().required(),
        name: Joi.string().trim().required(),
        weight: Joi.number().min(0).max(1).required(),
        description: Joi.string().trim().allow('').optional()
      })
    )
    .required(),

  completionType: Joi.string().valid('continuous', 'checkin', 'hybrid').required(),
  completionCondition: Joi.string().trim().allow('').optional(),
  isActive: Joi.boolean().optional()
});

export const updateTaskSchema = createTaskSchema.fork(
  ['title', 'description', 'categoryId', 'category', 'timeType', 'startTime', 'endTime', 'originalEndTime', 'repeatType', 'repeatDates', 'totalPoints', 'evaluationDimensions', 'completionType', 'completionCondition', 'isActive'],
  (schema) => schema.optional()
);

