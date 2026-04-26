import { useState, useEffect } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db, rtdb } from '../../utils/firebase';
import { ref as rtdbRef, onValue } from 'firebase/database';
import VerifiedBadge from './VerifiedBadge';

interface ChatViewProps {
  user: any;
  onUserClick: (userId: string) => void;
  preSelectedUserId?: string | null;
  onClearSelection?: () => void;
}

export default function ChatView({ user, onUserClick, preSelectedUserId, onClearSelection }: ChatViewProps) {

  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [onlineStatuses, setOnlineStatuses] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // 1. Fetch all users for chat list
    const q = query(collection(db, "users"), orderBy("name", "asc"));
    const unsubFirestore = onSnapshot(q, (snapshot) => {
      setUsers(snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(u => u.id !== user.uid) // Don't show self in chat list
      );
    });

    // 2. Listen to RTDB for real-time presence
    const statusRef = rtdbRef(rtdb, 'status');
    const unsubRTDB = onValue(statusRef, (snapshot) => {
        const statuses = snapshot.val() || {};
        const mapped: Record<string, boolean> = {};
        Object.entries(statuses).forEach(([uid, data]: [string, any]) => {
            mapped[uid] = data.isOnline;
        });
        setOnlineStatuses(mapped);
    });

    return () => {
        unsubFirestore();
        unsubRTDB();
    };
  }, [user.uid]);

  // Handle pre-selection from Public Profile
  useEffect(() => {
    if (preSelectedUserId && users.length > 0) {
        const target = users.find(u => u.id === preSelectedUserId);
        if (target) {
            setSelectedUser(target);
            if (onClearSelection) onClearSelection();
        }
    }
  }, [preSelectedUserId, users, onClearSelection]);

  useEffect(() => {
    if (selectedUser) {
      // Mock messages fetch
      setLoading(true);
      setTimeout(() => {
        setMessages([
          { id: '1', senderId: selectedUser.id, content: 'Hello there!', timestamp: new Date().toISOString() },
          { id: '2', senderId: user.uid, content: 'Hi! How are you?', timestamp: new Date().toISOString() }
        ]);
        setLoading(false);
      }, 500);
    }
  }, [selectedUser, user.uid]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    // Mock send message
    const newMsg = {
      id: Date.now().toString(),
      senderId: user.uid,
      content: newMessage,
      timestamp: new Date().toISOString()
    };

    setMessages([...messages, newMsg]);
    setNewMessage('');
  };

  return (
    <div className="h-full flex bg-black">
      {/* Chat List */}
      <div className="w-80 border-r border-gray-800 overflow-y-auto">
        <div className="p-4 border-b border-gray-800 bg-gray-900">
          <h2 className="text-xl font-bold text-white">Messages</h2>
        </div>
        <div className="divide-y divide-gray-800">
          {users.map((u) => (
            <button
              key={u.id}
              onClick={() => setSelectedUser(u)}
              className={`w-full p-4 flex items-center gap-3 hover:bg-gray-900 transition-colors ${
                selectedUser?.id === u.id ? 'bg-gray-900' : ''
              }`}
            >
              <div className="relative">
                <div 
                    className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={(e) => {
                        e.stopPropagation();
                        onUserClick(u.id);
                    }}
                >
                  {u.name[0]}
                </div>
                {onlineStatuses[u.id] && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-black"></span>
                )}
              </div>
              <div className="flex-1 text-left">
                <div className="flex items-center gap-2">
                  <p className="text-white font-medium">{u.name}</p>
                  <VerifiedBadge user={u} />
                </div>
                <p className="text-sm text-gray-400">
                  {onlineStatuses[u.id] ? 'Online' : 'Offline'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedUser ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-800 bg-gray-900 flex items-center justify-between">
              <div className="flex items-center gap-3 cursor-pointer group" onClick={() => onUserClick(selectedUser.id)}>
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center transition-transform group-hover:scale-105">
                  {selectedUser.name[0]}
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-white font-medium group-hover:text-pink-500 transition-colors">{selectedUser.name}</p>
                  <VerifiedBadge user={selectedUser} />
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-pink-500"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center text-gray-400 mt-8">
                  <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => {
                  const isOwn = message.senderId === user.uid;
                  return (
                    <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                        isOwn 
                          ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white' 
                          : 'bg-gray-800 text-white'
                      }`}>
                        <p>{message.content}</p>
                        <p className="text-xs opacity-70 mt-1">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-800 bg-gray-900">
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Type a message..."
                  className="bg-gray-800 border-gray-700 text-white"
                />
                <Button
                  onClick={handleSendMessage}
                  className="bg-gradient-to-r from-pink-600 to-purple-600"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-gray-400">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}