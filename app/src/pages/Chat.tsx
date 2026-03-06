import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, MessageCircle, Send, User, Users } from 'lucide-react';
import { chatApi, formatDate } from '@/lib/api';
import type { ChatRoom, ChatMessage, User as UserType } from '@/types';

export default function Chat() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserType[]>([]);
  const [showUserList, setShowUserList] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchRooms();
      const interval = setInterval(fetchRooms, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (selectedRoom) {
      fetchMessages(selectedRoom.id);
      const interval = setInterval(() => fetchMessages(selectedRoom.id), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchRooms = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await chatApi.getRooms(token);
      if (response.status === 'success') {
        setRooms(response.data || []);
      }
    } catch (error) {
      console.error('Error fetching rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (roomId: number) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await chatApi.getMessages(token, roomId);
      if (response.status === 'success') {
        setMessages(response.data?.messages || []);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const fetchChatableUsers = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await chatApi.getChatableUsers(token);
      if (response.status === 'success') {
        setUsers(response.data || []);
        setShowUserList(true);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const createRoom = async (userId: number) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await chatApi.createRoom(token, { user_id: userId });
      if (response.status === 'success') {
        setShowUserList(false);
        fetchRooms();
        // Find and select the new room
        const newRoom = rooms.find(r => r.id === response.data?.room_id);
        if (newRoom) {
          setSelectedRoom(newRoom);
        }
      }
    } catch (error) {
      console.error('Error creating room:', error);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedRoom) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await chatApi.sendMessage(token, {
        room_id: selectedRoom.id,
        message: newMessage
      });

      if (response.status === 'success') {
        setNewMessage('');
        fetchMessages(selectedRoom.id);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <MessageCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Silakan Login</h2>
          <p className="text-gray-500 mb-6">Anda perlu login untuk menggunakan fitur chat</p>
          <Link to="/login">
            <Button>Login Sekarang</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4">
          <Link to="/" className="text-gray-500 hover:text-blue-600 flex items-center mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali
          </Link>
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Chat</h1>
            <Button onClick={fetchChatableUsers} variant="outline">
              <Users className="w-4 h-4 mr-2" />
              Chat Baru
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 h-[calc(100vh-200px)]">
          {/* Chat Rooms List */}
          <Card className="md:col-span-1 overflow-hidden">
            <CardHeader className="p-4 border-b">
              <h3 className="font-semibold">Percakapan</h3>
            </CardHeader>
            <ScrollArea className="h-[calc(100%-60px)]">
              {loading ? (
                <div className="p-4 space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-lg" />
                  ))}
                </div>
              ) : rooms.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <p>Belum ada percakapan</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                    onClick={fetchChatableUsers}
                  >
                    Mulai Chat
                  </Button>
                </div>
              ) : (
                <div className="p-2">
                  {rooms.map((room) => (
                    <button
                      key={room.id}
                      onClick={() => setSelectedRoom(room)}
                      className={`w-full p-3 rounded-lg text-left transition-colors ${
                        selectedRoom?.id === room.id
                          ? 'bg-blue-50 border-blue-200'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-gray-500" />
                          </div>
                          {room.other_is_online && (
                            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{room.other_full_name}</p>
                          <p className="text-sm text-gray-500 truncate">
                            {room.last_message || 'Belum ada pesan'}
                          </p>
                        </div>
                        {room.unread_count > 0 && (
                          <Badge className="bg-red-500">{room.unread_count}</Badge>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </Card>

          {/* Chat Area */}
          <Card className="md:col-span-2 overflow-hidden flex flex-col">
            {selectedRoom ? (
              <>
                {/* Chat Header */}
                <CardHeader className="p-4 border-b flex flex-row items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-gray-500" />
                    </div>
                    {selectedRoom.other_is_online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">{selectedRoom.other_full_name}</p>
                    <p className="text-sm text-gray-500">
                      {selectedRoom.other_is_online ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </CardHeader>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${
                          message.sender_id === user?.id ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[70%] p-3 rounded-lg ${
                            message.sender_id === user?.id
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          <p>{message.message}</p>
                          <p
                            className={`text-xs mt-1 ${
                              message.sender_id === user?.id
                                ? 'text-blue-200'
                                : 'text-gray-500'
                            }`}
                          >
                            {formatDate(message.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Input */}
                <form onSubmit={sendMessage} className="p-4 border-t flex gap-2">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Tulis pesan..."
                    className="flex-1"
                  />
                  <Button type="submit" disabled={!newMessage.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>Pilih percakapan untuk memulai chat</p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* User List Dialog */}
      {showUserList && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md max-h-[80vh] overflow-hidden">
            <CardHeader className="p-4 border-b flex justify-between items-center">
              <h3 className="font-semibold">
                {isAdmin ? 'Pilih User' : 'Chat dengan Admin'}
              </h3>
              <Button variant="ghost" size="sm" onClick={() => setShowUserList(false)}>
                Tutup
              </Button>
            </CardHeader>
            <ScrollArea className="h-[calc(80vh-60px)]">
              <div className="p-2">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => createRoom(u.id)}
                    className="w-full p-3 rounded-lg text-left hover:bg-gray-50 flex items-center gap-3"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-gray-500" />
                      </div>
                      {u.is_online && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{u.full_name}</p>
                      <p className="text-sm text-gray-500">@{u.username}</p>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </div>
      )}
    </div>
  );
}
