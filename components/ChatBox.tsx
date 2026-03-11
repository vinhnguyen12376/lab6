'use client';

import { useEffect, useState, useRef } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ChatBox() {
    const [isOpen, setIsOpen] = useState(false);
    const [user, setUser] = useState<any>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            setUser(session?.user || null);
        };
        fetchUser();

        const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
        });

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (!user) {
            setMessages([]);
            return;
        }

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('Error fetching messages:', error);
                return;
            }

            if (data) {
                const formattedMessages = data.map((m: any) => ({
                    id: m.id,
                    role: m.sender_type,
                    content: m.content,
                }));
                // Any typed messages state with parts array to fix error
                setMessages(formattedMessages as any);
            }
        };
        fetchMessages();

        const channel = supabase
            .channel('public:messages')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    const newMsg = payload.new as any;
                    setMessages((current: any[]) => {
                        if (current.find(m => m.id === newMsg.id || m.content === newMsg.content)) return current;
                        return [...current, {
                            id: newMsg.id,
                            role: newMsg.sender_type,
                            content: newMsg.content,
                        }];
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading || !user) return;

        const userMsg = input.trim();
        setInput('');
        setIsLoading(true);

        try {
            const currentMessages = [...messages, { role: 'user', content: userMsg }];

            // Allow immediate UI update
            setMessages(currentMessages);

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: currentMessages,
                    userId: user.id
                })
            });

            if (!response.ok) {
                console.error('API Error:', await response.text());
                return;
            }

            // Consume the stream fully so the backend doesn't abort early
            // The actual UI update is still handled by Supabase Realtime
            await response.text();
        } catch (error) {
            console.error('Failed to send message:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (!user) {
        return (
            <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
                {isOpen && (
                    <div className="bg-white rounded-2xl shadow-xl w-[calc(100vw-3rem)] sm:w-80 p-6 flex flex-col items-center border border-gray-200 mb-4 relative text-center text-sm text-gray-600">
                        <button onClick={() => setIsOpen(false)} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 transition-colors">
                            <X size={16} />
                        </button>
                        <MessageCircle size={32} className="mb-3 text-blue-500" />
                        <p>Vui lòng đăng nhập để có thể chat với cửa hàng bạn nhé!</p>
                    </div>
                )}
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-gray-400 text-white p-4 rounded-full shadow-lg hover:bg-gray-500 hover:scale-105 transition-all duration-200 flex items-center justify-center"
                >
                    <MessageCircle size={28} />
                </button>
            </div>
        )
    }

    return (
        <>
            {isOpen ? (
                <div className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 z-50 bg-white sm:rounded-2xl shadow-xl w-full sm:w-96 flex flex-col overflow-hidden sm:border border-gray-200 h-[100dvh] sm:h-[500px]">
                    <div className="bg-blue-600 text-white p-4 flex justify-between items-center shrink-0 pt-safe">
                        <div className="font-semibold flex items-center gap-2">
                            <Avatar className="w-8 h-8">
                                <AvatarImage src="/bot-avatar.png" alt="Bot" />
                                <AvatarFallback className="text-blue-600 font-bold bg-white text-xs">AI</AvatarFallback>
                            </Avatar>
                            Chat Hỗ Trợ
                        </div>
                        <button onClick={() => setIsOpen(false)} className="hover:text-gray-200 transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 p-4 bg-gray-50 overflow-y-auto min-h-0">
                        <div className="space-y-4 flex flex-col pb-4">
                            {messages.length === 0 ? (
                                <div className="text-center text-gray-500 text-sm mt-4">
                                    Chào bạn! Cửa hàng có thể giúp gì cho bạn?
                                </div>
                            ) : (
                                messages.map((m: any, idx) => (
                                    <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[80%] rounded-2xl p-3 text-sm shadow-sm whitespace-pre-wrap ${m.role === 'user'
                                            ? 'bg-blue-600 text-white rounded-tr-none'
                                            : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                                            }`}>
                                            {m.content}
                                        </div>
                                    </div>
                                ))
                            )}
                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="max-w-[80%] rounded-2xl p-3 text-sm shadow-sm bg-white text-gray-800 border border-gray-100 rounded-tl-none">
                                        <span className="animate-pulse">Đang nhập...</span>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-100 flex items-center gap-2 shrink-0">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Nhập tin nhắn..."
                            className="flex-1 border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-black"
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            ) : (
                <div className="fixed bottom-6 right-6 z-50">
                    <button
                        onClick={() => setIsOpen(true)}
                        className="bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 hover:scale-105 transition-all duration-200 flex items-center justify-center animate-bounce group"
                    >
                        <MessageCircle size={28} className="group-hover:animate-pulse" />
                    </button>
                </div>
            )}
        </>
    );
}
