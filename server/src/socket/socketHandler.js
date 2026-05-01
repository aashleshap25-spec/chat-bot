const User = require("../models/User");
const Message = require("../models/Message");

// Map: userId (string) -> socketId
const connectedUsers = new Map();

function initializeSocket(io) {
  io.on("connection", async (socket) => {
    const userId = socket.handshake.query.userId;

    if (!userId) {
      socket.disconnect();
      return;
    }

    // Register user as online
    connectedUsers.set(userId, socket.id);
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastSeen: new Date(),
      });
    } catch (e) {
      console.error("Failed to update user online status:", e.message);
    }

    // Notify everyone of this user's online status
    io.emit("user_status", { userId, isOnline: true });
    console.log(`✅ User ${userId} connected (socket: ${socket.id})`);

    // ─── Send Message ──────────────────────────────────────────────────────
    // Emitted after REST POST /api/messages saves the message
    // payload: { message, receiverId }
    socket.on("send_message", async ({ message, receiverId }) => {
      const receiverSocketId = connectedUsers.get(receiverId);

      if (receiverSocketId) {
        // Deliver to receiver in real-time
        io.to(receiverSocketId).emit("receive_message", { message });

        // Update status to delivered
        try {
          await Message.findByIdAndUpdate(message._id, { status: "delivered" });
          // Notify sender that message was delivered
          socket.emit("message_status_update", {
            messageId: message._id,
            status: "delivered",
          });
          // Notify receiver to update their copy
          io.to(receiverSocketId).emit("message_status_update", {
            messageId: message._id,
            status: "delivered",
          });
        } catch (e) {
          console.error("Failed to update delivered status:", e.message);
        }
      }
    });

    // ─── Typing Indicators ──────────────────────────────────────────────────
    socket.on("typing", ({ receiverId, senderId, senderName }) => {
      const receiverSocketId = connectedUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("user_typing", { senderId, senderName });
      }
    });

    socket.on("stop_typing", ({ receiverId, senderId }) => {
      const receiverSocketId = connectedUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("user_stop_typing", { senderId });
      }
    });

    // ─── Message Seen ───────────────────────────────────────────────────────
    // payload: { messageId, senderId }
    socket.on("message_seen", async ({ messageId, senderId }) => {
      try {
        await Message.findByIdAndUpdate(messageId, { status: "seen" });

        // Tell the original sender their message was seen
        const senderSocketId = connectedUsers.get(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit("message_status_update", {
            messageId,
            status: "seen",
          });
        }
        // Also update receiver's local copy
        socket.emit("message_status_update", { messageId, status: "seen" });
      } catch (e) {
        console.error("Failed to update seen status:", e.message);
      }
    });

    // ─── Bulk Mark Seen ─────────────────────────────────────────────────────
    // When a user opens a conversation, mark all unread messages as seen
    socket.on("mark_conversation_seen", async ({ messageIds, senderId }) => {
      try {
        if (!messageIds || !messageIds.length) return;

        await Message.updateMany(
          { _id: { $in: messageIds }, status: { $ne: "seen" } },
          { status: "seen" }
        );

        const senderSocketId = connectedUsers.get(senderId);
        if (senderSocketId) {
          messageIds.forEach((messageId) => {
            io.to(senderSocketId).emit("message_status_update", {
              messageId,
              status: "seen",
            });
          });
        }
      } catch (e) {
        console.error("Failed to bulk mark seen:", e.message);
      }
    });

    // ─── Disconnect ──────────────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      connectedUsers.delete(userId);
      try {
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: new Date(),
        });
      } catch (e) {
        console.error("Failed to update user offline status:", e.message);
      }

      io.emit("user_status", { userId, isOnline: false });
      console.log(`❌ User ${userId} disconnected`);
    });
  });
}

module.exports = { initializeSocket };
