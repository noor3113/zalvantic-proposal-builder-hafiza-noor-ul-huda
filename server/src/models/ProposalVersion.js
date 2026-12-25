const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, default: '' },
  },
  { _id: false }
);

// An old version of a proposal. It is saved once and never changed.
const proposalVersionSchema = new mongoose.Schema({
  proposalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal', required: true },
  version: { type: Number, required: true },
  title: { type: String },
  sections: [sectionSchema],
  savedAt: { type: Date, default: Date.now },
});

proposalVersionSchema.index({ proposalId: 1, version: 1 }, { unique: true });

module.exports = mongoose.model('ProposalVersion', proposalVersionSchema);