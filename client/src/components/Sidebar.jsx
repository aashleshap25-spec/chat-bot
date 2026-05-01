import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import UserAvatar from "./UserAvatar";

function formatLastSeen(dateStr) {
  if (!dateStr) return "Offline";
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString();
}

export default function Sidebar({ selectedUser, onSelectUser, isOpen }) {
  const { user, logout } = useAuth();
  const { onlineUsers } = useSocket();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Fetch all users
  useEffect(() => {
    api
      .get("/users")
      .then((res) => setUsers(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Update online status in real-time
  useEffect(() => {
    if (!Object.keys(onlineUsers).length) return;
    setUsers((prev) =>
      prev.map((u) => ({
        ...u,
        isOnline:
          onlineUsers[u._id] !== undefined ? onlineUsers[u._id] : u.isOnline,
      }))
    );
  }, [onlineUsers]);

  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  const online = filtered.filter((u) => u.isOnline);
  const offline = filtered.filter((u) => !u.isOnline);

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon">💬</span>
          ChatApp
        </div>
        <button id="logout-btn" className="btn-logout" onClick={logout} title="Sign out">
          Sign out
        </button>
      </div>

      {/* Current user */}
      <div className="sidebar-me">
        <UserAvatar user={user} showDot isOnline size="sm" />
        <div className="sidebar-me-info">
          <div className="sidebar-me-name">{user.username}</div>
          <div className="sidebar-me-status">Online</div>
        </div>
      </div>

      {/* Search */}
      <div className="sidebar-search">
        <div className="search-input-wrap">
          <span className="search-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </span>
          <input
            id="search-users-input"
            className="search-input"
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* User list */}
      <div className="sidebar-list">
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.83rem" }}>
            Loading users...
          </div>
        ) : (
          <>
            {online.length > 0 && (
              <>
                <div className="sidebar-label">
                  <span style={{ color: "var(--online)" }}>●</span> Online — {online.length}
                </div>
                {online.map((u) => (
                  <UserItem
                    key={u._id}
                    user={u}
                    isOnline
                    isActive={selectedUser?._id === u._id}
                    onClick={() => onSelectUser(u)}
                  />
                ))}
              </>
            )}
            {offline.length > 0 && (
              <>
                <div className="sidebar-label">
                  <span style={{ color: "var(--offline)" }}>●</span> Offline
                </div>
                {offline.map((u) => (
                  <UserItem
                    key={u._id}
                    user={u}
                    isOnline={false}
                    isActive={selectedUser?._id === u._id}
                    onClick={() => onSelectUser(u)}
                    lastSeen={u.lastSeen}
                  />
                ))}
              </>
            )}
            {filtered.length === 0 && (
              <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.83rem" }}>
                No users found
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function UserItem({ user, isOnline, isActive, onClick, lastSeen }) {
  return (
    <div
      id={`user-item-${user._id}`}
      className={`user-item ${isActive ? "active" : ""}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
    >
      <UserAvatar user={user} isOnline={isOnline} showDot size="sm" />
      <div className="user-item-info">
        <div className="user-item-name">{user.username}</div>
        <div className={`user-item-status ${isOnline ? "online" : ""}`}>
          {isOnline ? "Active now" : formatLastSeen(lastSeen)}
        </div>
      </div>
    </div>
  );
}
