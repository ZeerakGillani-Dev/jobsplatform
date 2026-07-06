import { useEffect, useState, useRef } from 'react';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Send, Plus, Users, MessageCircle } from 'lucide-react';

export default function ChatPage() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [showGroup, setShowGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const msgEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<any>(null);

  useEffect(() => {
    loadConversations();
    if (isAdmin) api.get('/auth/users').then(r => setAllUsers(r.data));
    else api.get('/auth/users').catch(() => {});
    // Poll for new messages
    pollRef.current = setInterval(() => {
      if (activeConv) loadMessages(activeConv.id);
      loadConversations();
    }, 5000);
    return () => clearInterval(pollRef.current);
  }, []);

  useEffect(() => {
    if (activeConv) loadMessages(activeConv.id);
  }, [activeConv]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadConversations = async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConversations(res.data);
    } catch {}
  };

  const loadMessages = async (convId: string) => {
    const res = await api.get(`/chat/conversations/${convId}/messages`);
    setMessages(res.data);
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeConv) return;
    try {
      await api.post(`/chat/conversations/${activeConv.id}/messages`, { content: input });
      setInput('');
      loadMessages(activeConv.id);
    } catch (err) {
      toast('Failed to send', 'error');
    }
  };

  const startConversation = async (userId: string) => {
    const res = await api.post('/chat/conversations', { memberIds: [userId], isGroup: false });
    setActiveConv(res.data);
    loadConversations();
    setShowNew(false);
  };

  const createGroup = async () => {
    if (!groupName || selectedMembers.length === 0) return;
    const res = await api.post('/chat/conversations', { memberIds: selectedMembers, name: groupName, isGroup: true });
    setActiveConv(res.data);
    loadConversations();
    setShowGroup(false);
    setGroupName('');
    setSelectedMembers([]);
    toast('Group created', 'success');
  };

  const getConvName = (conv: any) => {
    if (conv.isGroup) return conv.name || 'Group Chat';
    const other = conv.members?.find((m: any) => m.id !== user?.id);
    return other ? `${other.firstName} ${other.lastName}` : 'Chat';
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] bg-[var(--tsh-surface)] rounded-xl border border-[var(--tsh-border)] overflow-hidden">
      {/* Sidebar */}
      <div className="w-72 border-r border-[var(--tsh-border)] flex flex-col">
        <div className="p-4 border-b border-[var(--tsh-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Messages</h2>
          <div className="flex gap-1">
            <button onClick={() => setShowNew(!showNew)} className="p-1.5 text-slate-400 hover:text-indigo-400 transition-colors"><Plus size={16} /></button>
            {isAdmin && <button onClick={() => setShowGroup(!showGroup)} className="p-1.5 text-slate-400 hover:text-indigo-400 transition-colors"><Users size={16} /></button>}
          </div>
        </div>

        {/* New DM selector */}
        {showNew && (
          <div className="p-3 border-b border-[var(--tsh-border)] bg-[var(--tsh-navy)]">
            <p className="text-[10px] text-slate-500 mb-2">Start a conversation:</p>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {allUsers.filter(u => u.id !== user?.id).map(u => (
                <button key={u.id} onClick={() => startConversation(u.id)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-indigo-500/10 rounded-lg transition-all">
                  {u.firstName} {u.lastName}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Group creator */}
        {showGroup && (
          <div className="p-3 border-b border-[var(--tsh-border)] bg-[var(--tsh-navy)]">
            <input value={groupName} onChange={e => setGroupName(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-xs text-white mb-2" placeholder="Group name" />
            <div className="space-y-1 max-h-32 overflow-y-auto mb-2">
              {allUsers.filter(u => u.id !== user?.id).map(u => (
                <label key={u.id} className="flex items-center gap-2 px-2 py-1 text-xs text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={selectedMembers.includes(u.id)}
                    onChange={e => setSelectedMembers(prev => e.target.checked ? [...prev, u.id] : prev.filter(id => id !== u.id))}
                    className="w-3 h-3 rounded" />
                  {u.firstName} {u.lastName}
                </label>
              ))}
            </div>
            <button onClick={createGroup} className="w-full py-1.5 bg-indigo-500 text-white text-xs rounded-lg hover:bg-indigo-600">Create Group</button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => (
            <button key={conv.id} onClick={() => setActiveConv(conv)}
              className={`w-full text-left px-4 py-3 border-b border-[var(--tsh-border)] transition-all ${
                activeConv?.id === conv.id ? 'bg-indigo-500/10' : 'hover:bg-white/5'
              }`}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white truncate">{getConvName(conv)}</span>
                {conv.unreadCount > 0 && (
                  <span className="w-5 h-5 flex items-center justify-center bg-indigo-500 text-white text-[10px] rounded-full">{conv.unreadCount}</span>
                )}
              </div>
              {conv.lastMessage && (
                <p className="text-xs text-slate-500 truncate mt-0.5">{conv.lastMessage.content}</p>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {activeConv ? (
          <>
            <div className="px-5 py-3.5 border-b border-[var(--tsh-border)] flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">
                {activeConv.isGroup ? <Users size={14} /> : getConvName(activeConv).split(' ').map((n: string) => n[0]).join('')}
              </div>
              <span className="text-sm font-medium text-white">{getConvName(activeConv)}</span>
              {activeConv.isGroup && <span className="text-[10px] text-slate-500">{activeConv.members?.length} members</span>}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.map(msg => {
                const isMe = msg.senderId === user?.id || msg.sender?.id === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                      isMe ? 'bg-indigo-500 text-white rounded-br-md' : 'bg-[var(--tsh-navy)] text-slate-200 border border-[var(--tsh-border)] rounded-bl-md'
                    }`}>
                      {!isMe && activeConv.isGroup && (
                        <span className="text-[10px] text-indigo-400 block mb-0.5">{msg.sender?.firstName}</span>
                      )}
                      <p>{msg.content}</p>
                      <span className={`text-[10px] block mt-1 ${isMe ? 'text-indigo-200' : 'text-slate-600'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={msgEndRef} />
            </div>

            <div className="p-4 border-t border-[var(--tsh-border)]">
              <div className="flex gap-2">
                <input value={input} onChange={e => setInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  placeholder="Type a message..." onKeyDown={e => e.key === 'Enter' && sendMessage()} />
                <button onClick={sendMessage} className="px-4 py-2.5 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-all">
                  <Send size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle size={40} className="mx-auto mb-3 text-slate-600" />
              <p className="text-sm text-slate-500">Select a conversation or start a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
