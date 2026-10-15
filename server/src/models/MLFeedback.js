import mongoose from 'mongoose';

const mlFeedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
      index: true
    },
    conversationId: {
      type: String,
      index: true
    },
    messageId: {
      type: String
    },
    feedbackType: {
      type: String,
      enum: ['positive', 'negative'],
      required: true
    },
    mistakeType: {
      type: String,
      enum: ['too_expensive', 'too_hectic', 'not_my_vibe', 'too_crowded', 'already_visited', 'other', null],
      default: null
    },
    userNote: {
      type: String,
      default: ''
    },
    situationState: {
      type: Object,
      default: {}
    },
    actionTaken: {
      type: String,
      default: ''
    },
    rewardAssigned: {
      type: Number,
      default: 0
    },
    weightAdjustment: {
      type: Object,
      default: {}
    }
  },
  { timestamps: true }
);

const MLFeedback = mongoose.model('MLFeedback', mlFeedbackSchema);

export default MLFeedback;
