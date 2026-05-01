import { useState, useEffect, useRef, useCallback } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

export function useChat(selectedUser) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Load chat history when selectedUser changes
  useEffect(() => {
    if (!selectedUser || !user) {
      setMessages([]);
      setConversationId(null);
      return;
    }

    let cancelled = false;

    const fetchHistory = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/messages/conversation/${selectedUser._id}`);
        if (cancelled) return;
        setMessages(res.data.messages);
        setConversationId(res.data.conversationId);

        // Mark received messages as seen
        if (socket && res.data.messages.length > 0) {
          const unread = res.data.messages
            .filter(
              (m) =>
                (m.sender._id || m.sender) !== user._id &&
                m.status !== "seen"
            )
            .map((m) => m._id);

          if (unread.length > 0) {
            socket.emit("mark_conversation_seen", {
              messageIds: unread,
              senderId: selectedUser._id,
            });
            setMessages((prev) =>
              prev.map((m) =>
                unread.includes(m._id) ? { ...m, status: "seen" } : m
              )
            );
          }
        }
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchHistory();
    return () => {
      cancelled = true;
    };
  }, [selectedUser?._id, user?._id, socket]);

  // Real-time socket events
  useEffect(() => {
    if (!socket) return;

    const handleReceive = ({ message }) => {
      // Only add if from the currently open conversation
      const senderId = message.sender._id || message.sender;
      if (selectedUser && senderId === selectedUser._id) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });

        // Mark as seen immediately since conversation is open
        socket.emit("message_seen", {
          messageId: message._id,
          senderId: selectedUser._id,
        });
      }
    };

    const handleStatusUpdate = ({ messageId, status }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, status } : m))
      );
    };

    const handleTyping = ({ senderId }) => {
      if (selectedUser && senderId === selectedUser._id) {
        setIsTyping(true);
      }
    };

    const handleStopTyping = ({ senderId }) => {
      if (selectedUser && senderId === selectedUser._id) {
        setIsTyping(false);
      }
    };

    socket.on("receive_message", handleReceive);
    socket.on("message_status_update", handleStatusUpdate);
    socket.on("user_typing", handleTyping);
    socket.on("user_stop_typing", handleStopTyping);

    return () => {
      socket.off("receive_message", handleReceive);
      socket.off("message_status_update", handleStatusUpdate);
      socket.off("user_typing", handleTyping);
      socket.off("user_stop_typing", handleStopTyping);
    };
  }, [socket, selectedUser?._id]);

  // Reset typing when user changes
  useEffect(() => {
    setIsTyping(false);
  }, [selectedUser?._id]);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  // Send message
  const sendMessage = useCallback(
    async (content) => {
      if (!content.trim() || !selectedUser) return;

      try {
        const res = await api.post("/messages", {
          receiverId: selectedUser._id,
          content: content.trim(),
        });

        const { message } = res.data;
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });

        // Notify receiver via socket
        if (socket) {
          socket.emit("send_message", {
            message,
            receiverId: selectedUser._id,
          });
        }
      } catch (err) {
        console.error("Failed to send message:", err);
        throw err;
      }
    },
    [selectedUser, socket]
  );

  // Emit typing events
  const emitTyping = useCallback(() => {
    if (!socket || !selectedUser || !user) return;

    socket.emit("typing", {
      receiverId: selectedUser._id,
      senderId: user._id,
      senderName: user.username,
    });

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop_typing", {
        receiverId: selectedUser._id,
        senderId: user._id,
      });
    }, 1500);
  }, [socket, selectedUser, user]);

  return {
    messages,
    loading,
    conversationId,
    isTyping,
    sendMessage,
    emitTyping,
    messagesEndRef,
  };
}
