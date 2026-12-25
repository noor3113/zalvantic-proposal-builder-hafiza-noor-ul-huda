const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, default: '' },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const acknowledgementSchema = new mongoose.Schema(
  {
    decision: { type: String, enum: ['accepted', 'declined'], required: true },
    name: { type: String, required: true, trim: true },
    at: { type: Date, default: Date.now },
    ip: { type: String },
  },
  { _id: false }
);

const proposalSchema = new mongoose.Schema(
  {
    quoteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quote', required: true },
    title: { type: String, trim: true, default: 'Proposal' },
    sections: [sectionSchema],
    version: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['draft', 'sent', 'accepted', 'declined'],
      default: 'draft',
    },
    shareToken: { type: String, unique: true, sparse: true },
    expiresAt: { type: Date },
    comments: [commentSchema],
    acknowledgement: acknowledgementSchema,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Proposal', proposalSchema);