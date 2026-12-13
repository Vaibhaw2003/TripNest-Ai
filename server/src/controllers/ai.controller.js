import aiService from '../services/ai.service.js';
import budgetService from '../services/budget.service.js';
import autonomousMLService from '../services/autonomousML.service.js';
import Conversation from '../models/Conversation.js';
import { isDatabaseConnected } from '../config/db.js';

export const chat = async (req, res, next) => {
  try {
    const { message, conversationId, sessionId, mood, model, messages: clientHistory, context = {} } = req.body;
    const userId = req.user ? (req.user._id || req.user.id) : null;

    let history = [];
    let conversation = null;

    if (isDatabaseConnected() && conversationId) {
      try {
        conversation = await Conversation.findById(conversationId);
        if (conversation) {
          history = conversation.messages.map((m) => ({
            role: m.role,
            content: m.content
          }));
        }
      } catch (err) {
        // invalid conversationId format, proceed afresh
      }
    }

    // Fallback to client-supplied conversation history when DB history is unavailable
    if (history.length === 0 && Array.isArray(clientHistory) && clientHistory.length > 0) {
      history = clientHistory.map((m) => ({
        role: m.role,
        content: m.content
      }));
    }

    const mergedContext = { ...context, ...(mood ? { mood } : {}) };
    const messagesToSend = [...history, { role: 'user', content: message }];
    const aiResponse = await aiService.chat(messagesToSend, mergedContext, { model });

    let activeConversationId = conversationId || `conv-${Date.now()}`;

    if (isDatabaseConnected()) {
      if (conversation) {
        conversation.messages.push({ role: 'user', content: message });
        conversation.messages.push({ role: 'assistant', content: aiResponse.content });
        if (mergedContext && Object.keys(mergedContext).length > 0) {
          conversation.context = { ...conversation.context, ...mergedContext };
        }
        await conversation.save();
        activeConversationId = conversation._id.toString();
      } else {
        const newConversation = await Conversation.create({
          userId: userId || undefined,
          sessionId: sessionId || (!userId ? `anon-${Date.now()}` : undefined),
          messages: [
            { role: 'user', content: message },
            { role: 'assistant', content: aiResponse.content }
          ],
          context: mergedContext
        });
        activeConversationId = newConversation._id.toString();
      }
    }

    res.status(200).json({
      success: true,
      data: {
        reply: aiResponse.content,
        provider: aiResponse.provider,
        model: aiResponse.model,
        demoMode: aiResponse.demoMode,
        aiError: aiResponse.aiError || null,
        conversationId: activeConversationId,
        detectedMood: aiResponse.detectedMood,
        adaptivePersona: aiResponse.adaptivePersona,
        confidence: aiResponse.confidence,
        isHinglish: aiResponse.isHinglish,
        autonomousModel: aiResponse.autonomousModel
      }
    });
  } catch (error) {
    next(error);
  }
};

export const submitFeedback = async (req, res, next) => {
  try {
    const userId = req.user ? (req.user._id || req.user.id) : null;
    const { feedbackType, mistakeType, userNote, situationState, actionTaken, conversationId, messageId } = req.body;

    const result = await autonomousMLService.learnFromFeedback({
      userId,
      feedbackType,
      mistakeType,
      userNote,
      situationState,
      actionTaken,
      conversationId,
      messageId
    });

    res.status(200).json({
      success: true,
      message: result.adjustmentSummary,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const getModelStats = async (req, res, next) => {
  try {
    const stats = await autonomousMLService.getModelTelemetry();
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
};

export const generateItinerary = async (req, res, next) => {
  try {
    const itineraryData = await aiService.generateItinerary(req.body);

    res.status(200).json({
      success: true,
      message: 'Itinerary generated successfully',
      data: {
        itinerary: itineraryData
      }
    });
  } catch (error) {
    next(error);
  }
};

export const estimateBudget = async (req, res, next) => {
  try {
    const { destination, days, travelers, budget, interests } = req.body;
    const breakdown = budgetService.calculateBudget({
      destination,
      days,
      travelers,
      budget,
      interests
    });

    res.status(200).json({
      success: true,
      data: breakdown
    });
  } catch (error) {
    next(error);
  }
};

export default {
  chat,
  submitFeedback,
  getModelStats,
  generateItinerary,
  estimateBudget
};
