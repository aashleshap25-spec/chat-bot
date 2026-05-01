import { useState } from "react";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";

export default function Chat() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setSidebarOpen(false); // close sidebar on mobile after selecting
  };

  return (
    <div className="chat-layout">
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? "visible" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <Sidebar
        selectedUser={selectedUser}
        onSelectUser={handleSelectUser}
        isOpen={sidebarOpen}
      />

      <ChatWindow
        selectedUser={selectedUser}
        onOpenSidebar={() => setSidebarOpen(true)}
      />
    </div>
  );
}
