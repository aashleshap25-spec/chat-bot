export default function UserAvatar({ user, size = "", showDot = true, isOnline = false }) {
  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : "??";

  const color = user?.avatarColor || "#e74c3c";

  return (
    <div className="avatar-wrap">
      <div
        className={`avatar ${size}`}
        style={{ background: color }}
        title={user?.username}
      >
        {initials}
      </div>
      {showDot && (
        <span className={`online-dot ${isOnline ? "" : "offline"}`} />
      )}
    </div>
  );
}
