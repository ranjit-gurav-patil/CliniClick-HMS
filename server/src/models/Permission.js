import mongoose from 'mongoose';

const permissionSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    module: { type: String, required: true, trim: true, lowercase: true, index: true },
    action: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, trim: true, default: '' },
  },
  { timestamps: true, collection: 'permissions' }
);

export const Permission = mongoose.model('Permission', permissionSchema);
