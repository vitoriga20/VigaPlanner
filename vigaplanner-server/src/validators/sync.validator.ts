import Joi from 'joi';

export const uploadSyncSchema = Joi.object({
  tasks: Joi.array().items(Joi.any()).required(),
  records: Joi.array().items(Joi.any()).required(),
  achievements: Joi.array().items(Joi.any()).optional(),
  user: Joi.any().required(),
  clientTimestamp: Joi.string().optional()
});

export const mergeSyncSchema = uploadSyncSchema;

