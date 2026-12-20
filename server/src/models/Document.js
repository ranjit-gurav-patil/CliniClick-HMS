import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['PATIENT_RECORD', 'LAB_REPORT', 'RADIOLOGY', 'PRESCRIPTION', 'EMPLOYEE_DOC', 'HOSPITAL_POLICY', 'OTHER'],
      default: 'OTHER',
      index: true,
    },
    ownerType: { type: String, enum: ['PATIENT', 'EMPLOYEE', 'HOSPITAL'], default: 'HOSPITAL' },
    ownerId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, default: 0 },
    storageDriver: { type: String, enum: ['database', 'local', 's3'], default: 'database' },
    storageKey: { type: String, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    downloadCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'documents' }
);

export const Document = mongoose.model('Document', documentSchema);
