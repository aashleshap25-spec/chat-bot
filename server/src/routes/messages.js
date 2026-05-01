const express = require("express");
const axios = require("axios");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const authenticate = require("../middleware/auth");

const router = express.Router();

// Helper: get or create conversation between two users
async function getOrCreateConversation(userId1, userId2) {
  let conversation = await Conversation.findOne({
    participants: { $all: [userId1, userId2], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [userId1, userId2],
    });
  }

  return conversation;
}

// Helper: call AI sentiment service
async function analyzeSentiment(text) {
  try {
    const response = await axios.post(
      `${process.env.AI_SERVICE_URL}/analyze`,
      { text },
      { timeout: 3000 }
    );
    return {
      sentiment: response.data.sentiment || "neutral",
      sentimentScore: response.data.score || 0,
    };
  } catch (err) {
    // AI service unavailable — silently fail
    return { sentiment: "unknown", sentimentScore: 0 };
  }
}

// GET /api/messages/conversation/:userId — Get chat history with a user
router.get("/conversation/:userId", authenticate, async (req, res) => {
  try {
    const conversation = await getOrCreateConversation(
      req.user._id,
      req.params.userId
    );

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("sender", "username avatarColor")
      .lean();

    // Return in chronological order
    messages.reverse();

    res.json({
      conversationId: conversation._id,
      messages,
      page,
      hasMore: messages.length === limit,
    });
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({ message: "Failed to fetch messages" });
  }
});

// POST /api/messages — Send a new message
router.post("/", authenticate, async (req, res) => {
  try {
    const { receiverId, content } = req.body;

    if (!receiverId || !content || !content.trim()) {
      return res.status(400).json({ message: "Receiver and content are required" });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({ message: "Message too long (max 2000 chars)" });
    }

    const conversation = await getOrCreateConversation(req.user._id, receiverId);

    // Analyze sentiment in background
    const { sentiment, sentimentScore } = await analyzeSentiment(content.trim());

    const message = await Message.create({
      conversationId: conversation._id,
      sender: req.user._id,
      receiver: receiverId,
      content: content.trim(),
      status: "sent",
      sentiment,
      sentimentScore,
    });

    // Update conversation last message
    await Conversation.findByIdAndUpdate(conversation._id, {
      lastMessage: message._id,
      lastMessageText: content.trim().substring(0, 100),
      lastMessageAt: new Date(),
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "username avatarColor")
      .lean();

    res.status(201).json({ message: populatedMessage, conversationId: conversation._id });
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ message: "Failed to send message" });
  }
});

// PATCH /api/messages/:id/seen — Mark message as seen
router.patch("/:id/seen", authenticate, async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.id,
      { status: "seen" },
      { new: true }
    );
    if (!message) return res.status(404).json({ message: "Message not found" });
    res.json(message);
  } catch (error) {
    res.status(500).json({ message: "Failed to update message status" });
  }
});

// GET /api/messages/conversations — Get all conversations for current user
router.get("/conversations/list", authenticate, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate("participants", "username avatarColor isOnline lastSeen")
      .populate("lastMessage")
      .sort({ lastMessageAt: -1 })
      .lean();

    res.json(conversations);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({ message: "Failed to fetch conversations" });
  }
});

module.exports = router;
