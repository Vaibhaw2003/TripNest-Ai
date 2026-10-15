import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
      index: true
    },
    sessionId: {
      type: String,
      index: true
    },
    messages: {
      type: [messageSchema],
      default: []
    },
    context: {
      destination: {
        type: String,
        default: ''
      },
      budget: {
        type: Number
      },
      travelers: {
        type: Number,
        default: 1
      },
      interests: {
        type: [String],
        default: []
      }
    }
  },
  {
    timestamps: true
  }
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;
