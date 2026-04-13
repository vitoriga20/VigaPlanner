import { Schema, model, type Document, type Model, Types } from 'mongoose';

export interface LogDocument extends Document {
  userId: Types.ObjectId;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId;
  details?: unknown;
  createdAt: Date;
}

const LogSchema = new Schema<LogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId },
    details: { type: Schema.Types.Mixed }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

LogSchema.index({ userId: 1, createdAt: -1 });

export const Log: Model<LogDocument> = model<LogDocument>('Log', LogSchema);

