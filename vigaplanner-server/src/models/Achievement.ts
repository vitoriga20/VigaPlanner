import { Schema, model, type Document, type Model, Types } from 'mongoose';

export interface AchievementDocument extends Document {
  userId: Types.ObjectId;
  type: string;
  name: string;
  description?: string;
  icon: string;
  earnedAt: Date;
}

const AchievementSchema = new Schema<AchievementDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String },
    icon: { type: String, default: '🏆' },
    earnedAt: { type: Date, default: Date.now }
  },
  { timestamps: false }
);

AchievementSchema.index({ userId: 1, type: 1 });

export const Achievement: Model<AchievementDocument> = model<AchievementDocument>(
  'Achievement',
  AchievementSchema
);

