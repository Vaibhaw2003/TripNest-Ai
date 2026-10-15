import mongoose from 'mongoose';

const mlModelMemorySchema = new mongoose.Schema(
  {
    modelId: {
      type: String,
      required: true,
      unique: true,
      default: 'tripnest-autonomous-v1'
    },
    version: {
      type: String,
      default: '1.0.0'
    },
    learningRate: {
      type: Number,
      default: 0.15
    },
    discountFactor: {
      type: Number,
      default: 0.85
    },
    qTable: {
      type: Map,
      of: Object,
      default: {}
    },
    penaltyWeights: {
      too_expensive: { type: Number, default: 0 },
      too_hectic: { type: Number, default: 0 },
      not_my_vibe: { type: Number, default: 0 },
      too_crowded: { type: Number, default: 0 },
      already_visited: { type: Number, default: 0 }
    },
    totalDecisions: {
      type: Number,
      default: 0
    },
    totalApprovals: {
      type: Number,
      default: 0
    },
    totalMistakes: {
      type: Number,
      default: 0
    },
    recentMistakes: [
      {
        timestamp: { type: Date, default: Date.now },
        situation: String,
        actionTaken: String,
        mistakeType: String,
        learnedAdjustment: String,
        penalty: Number
      }
    ],
    lastTrainedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

const MLModelMemory = mongoose.model('MLModelMemory', mlModelMemorySchema);

export default MLModelMemory;
