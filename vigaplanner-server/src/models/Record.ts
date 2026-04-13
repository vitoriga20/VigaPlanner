import { Schema, model, type Document, type Model, Types } from 'mongoose';

export interface RecordDimension {
  id: string;
  name: string;
  score: number;
  weight: number;
}

export interface RecordDocument extends Document {
  userId: Types.ObjectId;
  taskId: Types.ObjectId;
  date: string;
  points: number;
  dimensions: RecordDimension[];
  note?: string;
  conditionMet?: boolean;
  completedAt: Date;
  createdAt: Date;
}

const RecordSchema = new Schema<RecordDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    date: { type: String, required: true },
    points: { type: Number, default: 0, min: 0 },
    dimensions: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        score: { type: Number, min: 0, max: 100 },
        weight: { type: Number, default: 1 }
      }
    ],
    note: { type: String, maxlength: 1000 },
    conditionMet: { type: Boolean, default: false },
    completedAt: { type: Date, default: Date.now }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

RecordSchema.index({ userId: 1, taskId: 1, date: 1 }, { unique: true });
RecordSchema.index({ userId: 1, date: -1 });
RecordSchema.index({ taskId: 1 });

export const Record: Model<RecordDocument> = model<RecordDocument>('Record', RecordSchema);

