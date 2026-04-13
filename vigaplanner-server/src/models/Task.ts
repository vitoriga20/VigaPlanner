import { Schema, model, type Document, type Model, Types } from 'mongoose';

export interface EvaluationDimension {
  id: string;
  name: string;
  weight: number;
  description?: string;
}

export interface TaskDocument extends Document {
  userId: Types.ObjectId;
  title: string;
  description: string;
  categoryId: string;
  timeType: 'point' | 'period' | 'fullday';
  startTime: Date;
  endTime: Date;
  originalEndTime?: Date;
  repeatType: 'daily' | 'custom' | 'none';
  repeatDates: string[];
  totalPoints: number;
  evaluationDimensions: EvaluationDimension[];
  completionType: 'continuous' | 'checkin' | 'hybrid';
  completionCondition?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<TaskDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, maxlength: 100 },
    description: { type: String, default: '', maxlength: 500 },
    categoryId: { type: String, default: 'default' },
    timeType: { type: String, enum: ['point', 'period', 'fullday'], default: 'fullday' },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    originalEndTime: { type: Date },
    repeatType: { type: String, enum: ['daily', 'custom', 'none'], default: 'none' },
    repeatDates: [{ type: String }],
    totalPoints: { type: Number, default: 0, min: 0 },
    evaluationDimensions: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        weight: { type: Number, default: 1 },
        description: { type: String }
      }
    ],
    completionType: {
      type: String,
      enum: ['continuous', 'checkin', 'hybrid'],
      default: 'continuous'
    },
    completionCondition: { type: String },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

TaskSchema.index({ userId: 1, createdAt: -1 });
TaskSchema.index({ userId: 1, isActive: 1 });
TaskSchema.index({ userId: 1, startTime: 1, endTime: 1 });

export const Task: Model<TaskDocument> = model<TaskDocument>('Task', TaskSchema);

