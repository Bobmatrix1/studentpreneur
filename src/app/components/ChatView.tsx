import { useState, useEffect } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { toast } from 'sonner';

interface ChatViewProps {
  user: any;
}

export default function ChatView({ user }: ChatViewProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Mock users
    setUsers([
      { id: '1', name: 'Admin', online: true, lastSeen: new Date().toISOString() },
      { id: '2', name: 'Contestant 1', online: false, lastSeen: new Date().toISOString() }
    ]);
  }, []);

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
                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                  {u.name[0]}
                </div>
                {u.online && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-black"></span>
                )}
              </div>
              <div className="flex-1 text-left">
                <p className="text-white font-medium">{u.name}</p>
                <p className="text-sm text-gray-400">
                  {u.online ? 'Online' : 'Offline'}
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
            <div className="p-4 border-b border-gray-800 bg-gray-900 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                {selectedUser.name[0]}
              </div>
              <div>
                <p className="text-white font-medium">{selectedUser.name}</p>
                <p className="text-sm text-gray-400">
                  {selectedUser.online ? 'Online' : 'Offline'}
                </p>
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