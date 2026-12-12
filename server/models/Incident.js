const mongoose = require('mongoose');

const timelineEntrySchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    service: { type: String, trim: true, maxlength: 200, default: '' },
    severity: {
      type: String,
      required: true,
      enum: ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'],
    },
    status: {
      type: String,
      enum: ['Investigating', 'Identified', 'Monitoring', 'Resolved'],
      default: 'Investigating',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timeline: { type: [timelineEntrySchema], default: [] },
    postmortem: {
      rootCause: { type: String, trim: true, maxlength: 10000, default: '' },
      impact: { type: String, trim: true, maxlength: 10000, default: '' },
      resolution: { type: String, trim: true, maxlength: 10000, default: '' },
      lessonsLearned: { type: String, trim: true, maxlength: 10000, default: '' },
      actionItems: [{ type: String, trim: true, maxlength: 1000 }],
    },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

incidentSchema.pre('save', function updateResolvedAt() {
  if (this.isModified('status')) {
    this.resolvedAt = this.status === 'Resolved' ? this.resolvedAt || new Date() : null;
  }
});

module.exports = mongoose.models.Incident || mongoose.model('Incident', incidentSchema);