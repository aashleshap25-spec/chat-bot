import { useState, useRef, useEffect } from "react";
import { useSocket } from "../context/SocketContext";
import { useChat } from "../hooks/useChat";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import UserAvatar from "./UserAvatar";

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });
}

function groupByDate(messages) {
  const groups = [];
  let lastDate = null;
  messages.forEach((msg) => {
    const date = new Date(msg.createdAt).toDateString();
    if (date !== lastDate) {
      groups.push({ type: "date", label: formatDate(msg.createdAt), id: date });
      lastDate = date;
    }
    groups.push({ type: "message", data: msg, id: msg._id });
  });
  return groups;
}

export default function ChatWindow({ selectedUser, onOpenSidebar }) {
  const { onlineUsers } = useSocket();
  const { messages, loading, isTyping, sendMessage, emitTyping, messagesEndRef } =
    useChat(selectedUser);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const textareaRef = useRef(null);

  const isOnline =
    selectedUser &&
    (onlineUsers[selectedUser._id] !== undefined
      ? onlineUsers[selectedUser._id]
      : selectedUser.isOnline);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const content = input.trim();
    setInput("");
    setSending(true);
    try {
      await sendMessage(content);
    } catch {
      setInput(content); // restore on error
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    emitTyping();
  };

  if (!selectedUser) {
    return (
      <main className="chat-window">
        <div className="chat-empty">
          <div className="chat-empty-icon">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#bdc1c6" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div className="chat-empty-title">Select a conversation</div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.855rem", textAlign: "center", maxWidth: 280, lineHeight: 1.6 }}>
            Choose someone from the sidebar to start chatting
          </div>
        </div>
      </main>
    );
  }

  const grouped = groupByDate(messages);

  return (
    <main className="chat-window">
      {/* Header */}
      <div className="chat-header">
        <button
          id="open-sidebar-btn"
          className="btn-menu"
          onClick={onOpenSidebar}
          aria-label="Open sidebar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <UserAvatar user={selectedUser} isOnline={isOnline} showDot />
        <div className="chat-header-info">
          <div className="chat-header-name">{selectedUser.username}</div>
          <div className={`chat-header-status ${isOnline ? "online" : ""}`}>
            {isTyping
              ? "typing..."
              : isOnline
              ? "Active now"
              : `Last seen ${selectedUser.lastSeen
                  ? new Date(selectedUser.lastSeen).toLocaleString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      month: "short",
                      day: "numeric",
                    })
                  : "recently"}`}
          </div>
        </div>
      </div>

      {/* Messages */}
      {loading ? (
        <div className="spinner-wrap">
          <div className="spinner" />
        </div>
      ) : (
        <div className="messages-area" id="messages-area">
          {messages.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted)",
                fontSize: "0.855rem",
              }}
            >
              No messages yet. Say hello! 👋
            </div>
          ) : (
            grouped.map((item) =>
              item.type === "date" ? (
                <div key={item.id} className="date-divider">
                  <div className="date-divider-line" />
                  <span className="date-divider-text">{item.label}</span>
                  <div className="date-divider-line" />
                </div>
              ) : (
                <MessageBubble key={item.id} message={item.data} />
              )
            )
          )}
          {isTyping && <TypingIndicator username={selectedUser.username} />}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input area */}
      <div className="message-input-area">
        <div className="message-input-row">
          <textarea
            id="message-input"
            ref={textareaRef}
            className="message-input"
            placeholder={`Type a message...`}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            rows={1}
            aria-label="Message input"
          />
          <button
            id="send-btn"
            className="btn-send"
            onClick={handleSend}
            disabled={!input.trim() || sending}
            aria-label="Send message"
            title="Send (Enter)"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    </main>
  );
}
