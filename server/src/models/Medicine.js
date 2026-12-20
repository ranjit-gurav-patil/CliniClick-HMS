import mongoose from 'mongoose';

const medicineSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    genericName: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'GENERAL' },
    manufacturer: { type: String, trim: true, default: '' },
    unit: { type: String, default: 'tablet' },
    batchNumber: { type: String, trim: true, default: '' },
    expiryDate: { type: Date, default: null, index: true },
    stockQuantity: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 20 },
    purchasePrice: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'medicines' }
);

medicineSchema.index({ hospital: 1, code: 1 }, { unique: true });

export const Medicine = mongoose.model('Medicine', medicineSchema);
