import { useAuth } from "../context/AuthContext";

const SENTIMENT_CONFIG = {
  positive: { label: "Positive", icon: "✓", cls: "positive" },
  negative: { label: "Negative", icon: "✗", cls: "negative" },
  neutral:  { label: "Neutral",  icon: "—", cls: "neutral"  },
  unknown:  { label: null, icon: null, cls: null },
};

const STATUS_ICONS = {
  sent:      { icon: "✓",  cls: "" },
  delivered: { icon: "✓✓", cls: "" },
  seen:      { icon: "✓✓", cls: "seen" },
};

function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageBubble({ message }) {
  const { user } = useAuth();
  const isSent = message.sender._id === user._id || message.sender === user._id;

  const sentiment = SENTIMENT_CONFIG[message.sentiment] || SENTIMENT_CONFIG.unknown;
  const status = STATUS_ICONS[message.status] || STATUS_ICONS.sent;

  return (
    <div className={`message-row ${isSent ? "sent" : "recv"}`}>
      <div className={`bubble ${isSent ? "sent" : "recv"}`}>
        <div className="bubble-text">{message.content}</div>

        {/* Sentiment badge — shown subtly below message */}
        {sentiment.cls && (
          <div className={`sentiment-badge ${sentiment.cls}`}>
            {sentiment.icon} {sentiment.label}
          </div>
        )}

        <div className="bubble-footer">
          <span className="bubble-time">{formatTime(message.createdAt)}</span>
          {isSent && (
            <span className={`status-icon ${status.cls}`} title={message.status}>
              {status.icon}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
