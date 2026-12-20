import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
    phone: { type: String, trim: true, maxlength: 32, default: '' },
    hospitalName: { type: String, required: true, trim: true, maxlength: 160 },
    bedCapacity: { type: String, trim: true, maxlength: 40, default: '' },
    message: { type: String, trim: true, maxlength: 1500, default: '' },
    status: {
      type: String,
      enum: ['NEW', 'CONTACTED', 'DEMO_SCHEDULED', 'CLOSED'],
      default: 'NEW',
      index: true,
    },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    source: { type: String, default: 'landing_page' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'enquiries' }
);

enquirySchema.index({ createdAt: -1, status: 1 });

export const Enquiry = mongoose.model('Enquiry', enquirySchema);
