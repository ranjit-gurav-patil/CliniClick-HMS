import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    sku: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: ['MEDICAL_SUPPLY', 'CONSUMABLE', 'EQUIPMENT', 'GENERAL', 'PHARMACY'], default: 'GENERAL' },
    unit: { type: String, default: 'unit' },
    quantity: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 10 },
    unitCost: { type: Number, default: 0 },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    location: { type: String, trim: true, default: '' },
    expiryDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'inventory' }
);

inventorySchema.index({ hospital: 1, sku: 1 }, { unique: true });

export const Inventory = mongoose.model('Inventory', inventorySchema);
