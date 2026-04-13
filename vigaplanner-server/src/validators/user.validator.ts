import Joi from 'joi';

export const updateProfileSchema = Joi.object({
  nickname: Joi.string().max(50).optional(),
  avatar: Joi.string().uri().optional()
});

export const updateSettingsSchema = Joi.object({
  theme: Joi.string().valid('light', 'dark', 'auto').optional(),
  notifications: Joi.boolean().optional(),
  language: Joi.string().optional(),
  autoLogin: Joi.boolean().optional()
});

