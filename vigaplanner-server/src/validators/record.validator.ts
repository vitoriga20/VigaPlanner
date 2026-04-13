import Joi from 'joi';

const ymdPattern = /^\d{4}-\d{2}-\d{2}$/;

const dimensionSchema = Joi.object({
  id: Joi.string().trim().required(),
  name: Joi.string().trim().required(),
  score: Joi.number().min(0).max(100).required(),
  weight: Joi.number().min(0).max(1).required()
});

export const createRecordSchema = Joi.object({
  taskId: Joi.string().required(),
  date: Joi.string().pattern(ymdPattern).required(),
  points: Joi.number().min(0).optional(), // 前端会传，但后端会重算并以重算结果为准
  dimensions: Joi.array().min(1).items(dimensionSchema).required(),
  note: Joi.string().trim().allow('').max(1000).optional(),
  conditionMet: Joi.boolean().optional(),
  completedAt: Joi.any().optional()
});

export const updateRecordSchema = createRecordSchema.fork(
  ['taskId', 'points'],
  (schema) => schema.optional()
);

