import { Schema, model, type Document, type Model } from 'mongoose';

export interface UserSettings {
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  language: string;
  autoLogin: boolean;
}

export interface UserDocument extends Document {
  username: string;
  passwordHash: string;
  nickname: string;
  avatar: string;
  points: number;
  totalPoints: number;
  level: number;
  settings: UserSettings;
  refreshToken?: string;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

const UserSchema = new Schema<UserDocument>(
  {
    username: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    nickname: { type: String, required: true, maxlength: 50 },
    avatar: { type: String, default: '' },
    points: { type: Number, default: 0, min: 0 },
    totalPoints: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1, max: 10 },
    settings: {
      theme: { type: String, enum: ['light', 'dark', 'auto'], default: 'auto' },
      notifications: { type: Boolean, default: true },
      language: { type: String, default: 'zh-CN' },
      autoLogin: { type: Boolean, default: true }
    },
    refreshToken: { type: String },
    lastLoginAt: { type: Date }
  },
  { timestamps: true }
);

UserSchema.index({ createdAt: -1 });

export const User: Model<UserDocument> = model<UserDocument>('User', UserSchema);

