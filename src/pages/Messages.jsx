import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getStorageData, setStorageData, generateId } from '../utils/localStorage';
import { Send, Image as ImageIcon, Phone, Video, PhoneOff, MicOff, CameraOff } from 'lucide-react';

const Messages = () => {
    const { currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');

    // File and Media states
    const fileInputRef = useRef(null);
    const messagesEndRef = useRef(null);

    // Call states
    const [activeCall, setActiveCall] = useState(null); // 'audio', 'video'
    const [callStatus, setCallStatus] = useState('ringing'); // 'ringing', 'connected'
    const [stream, setStream] = useState(null);
    const localVideoRef = useRef(null);

    useEffect(() => {
        // Load restricted friends only instead of all users
        const friendRequests = getStorageData('friendRequests', []);
        const friendIds = friendRequests
            .filter(r => r.status === 'accepted' && (r.senderId === currentUser.id || r.receiverId === currentUser.id))
            .map(r => r.senderId === currentUser.id ? r.receiverId : r.senderId);

        const allUsers = getStorageData('users', []);
        setUsers(allUsers.filter(u => friendIds.includes(u.id)));
    }, [currentUser.id]);

    useEffect(() => {
        if (selectedUser) {
            loadMessages();
        }
    }, [selectedUser]);

    useEffect(() => {
        const interval = setInterval(() => {
            if (selectedUser) {
                loadMessages();
            }
        }, 2000);
        return () => clearInterval(interval);
    }, [selectedUser]);

    const loadMessages = () => {
        if (!selectedUser) return;
        const allMessages = getStorageData('messages', []);

        // Mark as read organically
        let modified = false;
        const updatedMessages = allMessages.map(m => {
            if (m.receiverId === currentUser.id && m.senderId === selectedUser.id && !m.read) {
                modified = true;
                return { ...m, read: true };
            }
            return m;
        });

        if (modified) {
            setStorageData('messages', updatedMessages);
            window.dispatchEvent(new Event('storage'));
        }

        const conversation = updatedMessages.filter(m =>
            (m.senderId === currentUser.id && m.receiverId === selectedUser.id) ||
            (m.senderId === selectedUser.id && m.receiverId === currentUser.id)
        ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        setMessages(conversation);
        scrollToBottom();
    };

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const saveMessage = (text, attachment = null, attachmentType = null) => {
        const newMessage = {
            id: generateId(),
            senderId: currentUser.id,
            receiverId: selectedUser.id,
            text: text,
            attachment: attachment,
            attachmentType: attachmentType,
            timestamp: new Date().toISOString(),
            read: false
        };

        const allMessages = getStorageData('messages', []);
        setStorageData('messages', [...allMessages, newMessage]);
        loadMessages();
        window.dispatchEvent(new Event('storage'));
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!inputText.trim() || !selectedUser) return;
        saveMessage(inputText);
        setInputText('');
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2.5 * 1024 * 1024) {
                alert("Due to local storage constraints, please upload media under 2.5MB.");
                return;
            }
            const isVideo = file.type.startsWith('video');
            const reader = new FileReader();
            reader.onloadend = () => {
                saveMessage('', reader.result, isVideo ? 'video' : 'image');
            };
            reader.readAsDataURL(file);
        }
    };

    // Call System Methods
    const startCall = async (type) => {
        setActiveCall(type);
        setCallStatus('ringing');
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: type === 'video',
                audio: true
            });
            setStream(mediaStream);

            // Auto-answer simulation after 3 seconds
            setTimeout(() => {
                setCallStatus('connected');
            }, 3000);
        } catch (err) {
            console.error("Failed to acquire media devices:", err);
            alert("Hardware permissions are denied or unavailable!");
            setActiveCall(null);
        }
    };

    useEffect(() => {
        if (stream && localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
        }
    }, [stream, activeCall]);

    const endCall = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        setStream(null);
        setActiveCall(null);
    };

    const formatTime = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getUnreadCountsByFriend = (friendId) => {
        const allMessages = getStorageData('messages', []);
        return allMessages.filter(m => m.receiverId === currentUser.id && m.senderId === friendId && !m.read).length;
    };

    return (
        <>
            <div className="card animate-fade-in" style={{ display: 'flex', height: 'calc(100vh - 120px)', overflow: 'hidden', maxWidth: '1200px', margin: '0 auto' }}>

                {/* Sidebar: Users List */}
                <div style={{ width: '340px', borderRight: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '1.2rem', borderBottom: '1px solid var(--border-light)', fontWeight: 'bold', fontSize: '1.2rem' }}>
                        Direct
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto' }}>
                        {users.map(u => {
                            const unreadCount = getUnreadCountsByFriend(u.id);
                            return (
                                <div
                                    key={u.id}
                                    onClick={() => setSelectedUser(u)}
                                    className="user-list-item"
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        padding: '1rem',
                                        cursor: 'pointer',
                                        backgroundColor: selectedUser?.id === u.id ? 'var(--border-light)' : 'transparent',
                                        borderBottom: '1px solid var(--border-light)',
                                        transition: 'background 0.2s'
                                    }}
                                >
                                    <div style={{ position: 'relative' }}>
                                        <img src={u.avatar} alt={u.username} style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: unreadCount > 0 ? '700' : '500', color: 'var(--text-primary)' }}>{u.username}</div>
                                        <div style={{ fontSize: '0.85rem', color: unreadCount > 0 ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: unreadCount > 0 ? '700' : '400' }}>
                                            {unreadCount > 0 ? `Sent a new message` : `Tap to chat`}
                                        </div>
                                    </div>
                                    {unreadCount > 0 && (
                                        <div style={{ backgroundColor: '#ef4444', color: 'white', fontSize: '0.75rem', fontWeight: 'bold', width: '22px', height: '22px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {unreadCount}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                        {users.length === 0 && (
                            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                No friends to message yet! Connect to start chatting.
                            </div>
                        )}
                    </div>
                </div>

                {/* Main Panel: Chat area */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: 'var(--surface)' }}>
                    {selectedUser ? (
                        <>
                            {/* Chat header */}
                            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--surface)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <img src={selectedUser.avatar} alt={selectedUser.username} style={{ width: '44px', height: '44px', borderRadius: '50%' }} />
                                    <div>
                                        <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{selectedUser.username}</div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Instagram clone secured chat</div>
                                    </div>
                                </div>

                                {/* Call Action Buttons */}
                                <div style={{ display: 'flex', gap: '18px', marginRight: '10px' }}>
                                    <button onClick={() => startCall('audio')} style={{ background: 'none', color: 'var(--text-primary)' }}><Phone size={26} /></button>
                                    <button onClick={() => startCall('video')} style={{ background: 'none', color: 'var(--text-primary)' }}><Video size={30} /></button>
                                </div>
                            </div>

                            {/* Messages area */}
                            <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {messages.length === 0 && (
                                    <div style={{ textAlign: 'center', margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--text-secondary)' }}>
                                        <img src={selectedUser.avatar} style={{ width: '96px', height: '96px', borderRadius: '50%', marginBottom: '1rem' }} />
                                        <h2>{selectedUser.username}</h2>
                                        <p>Instagram clone interaction setup completed.</p>
                                    </div>
                                )}
                                {messages.map((m, index) => {
                                    const isMine = m.senderId === currentUser.id;
                                    return (
                                        <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                                            <div style={{
                                                background: isMine ? '#efefef' : 'transparent',
                                                color: 'var(--text-primary)',
                                                padding: (m.attachment) ? '0' : '12px 18px',
                                                borderRadius: '24px',
                                                maxWidth: '75%',
                                                border: (isMine || m.attachment) ? 'none' : '1px solid var(--border)',
                                                fontSize: '0.95rem',
                                                overflow: 'hidden'
                                            }}>
                                                {m.text && <div style={{ padding: m.attachment ? '8px 12px' : 0 }}>{m.text}</div>}

                                                {/* Render Attached Media Inline */}
                                                {m.attachment && (
                                                    m.attachmentType === 'video' ? (
                                                        <video src={m.attachment} controls preload="metadata" style={{ maxWidth: '280px', borderRadius: '16px', display: 'block' }} />
                                                    ) : (
                                                        <img src={m.attachment} alt="attachment" style={{ maxWidth: '280px', borderRadius: '16px', display: 'block' }} />
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input area */}
                            <div style={{ padding: '1rem', backgroundColor: 'var(--surface)' }}>
                                <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>

                                    {/* File Upload Hidden Input */}
                                    <div style={{ position: 'relative' }}>
                                        <button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', color: 'var(--text-primary)' }}>
                                            <ImageIcon size={30} />
                                        </button>
                                        <input
                                            type="file"
                                            accept="image/*,video/*"
                                            ref={fileInputRef}
                                            onChange={handleFileSelect}
                                            style={{ display: 'none' }}
                                        />
                                    </div>

                                    <input
                                        type="text"
                                        value={inputText}
                                        onChange={(e) => setInputText(e.target.value)}
                                        placeholder="Message..."
                                        className="input-field"
                                        style={{ borderRadius: '24px', backgroundColor: '#f8fafc', border: '1px solid var(--border)', flex: 1 }}
                                    />

                                    <button
                                        type="submit"
                                        disabled={!inputText.trim()}
                                        style={{ background: 'none', color: '#0095f6', padding: '0 10px', opacity: inputText.trim() ? 1 : 0.4, cursor: inputText.trim() ? 'pointer' : 'default', fontWeight: 'bold' }}
                                    >
                                        Send
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-primary)' }}>
                            <div style={{ padding: '2rem', border: '2px solid var(--text-primary)', borderRadius: '50%', marginBottom: '1rem' }}>
                                <Send size={48} />
                            </div>
                            <h2>Your Messages</h2>
                            <p style={{ color: 'var(--text-secondary)' }}>Send private photos and messages to a friend.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Call System Screen Overlay */}
            {activeCall && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#1a1a1a', zIndex: 9999, display: 'flex', flexDirection: 'column', color: 'white' }}>

                    {/* User's local webcam feed (simulating call capability natively) */}
                    {activeCall === 'video' && stream && (
                        <video
                            ref={localVideoRef}
                            autoPlay
                            muted
                            playsInline
                            style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', opacity: 0.8 }}
                        />
                    )}

                    {/* Incoming UI Info */}
                    <div style={{ position: 'relative', zIndex: 10, padding: '60px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                        <img src={selectedUser.avatar} style={{ width: '120px', height: '120px', borderRadius: '50%', marginBottom: '1rem', border: '3px solid white', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }} />
                        <h2 style={{ fontSize: '1.8rem', marginBottom: '8px' }}>{selectedUser.username}</h2>
                        <p style={{ color: '#ccc', fontSize: '1.1rem' }}>
                            {callStatus === 'ringing' ? (activeCall === 'video' ? 'Calling video...' : 'Calling audio...') : '00:01 Connected'}
                        </p>
                    </div>

                    {/* Action Interface */}
                    <div style={{ position: 'relative', zIndex: 10, padding: '40px', display: 'flex', justifyContent: 'center', gap: '30px', backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)' }}>
                        {/* Stub settings buttons layout matching instagram's layout precisely */}
                        <div style={{ display: 'flex', gap: '20px' }}>
                            {activeCall === 'video' && (
                                <button style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.4)' }}>
                                    <CameraOff size={28} />
                                </button>
                            )}
                            <button style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.4)' }}>
                                <MicOff size={28} />
                            </button>

                            {/* Hang Up Action */}
                            <button onClick={endCall} style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#ef4444', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(239,68,68,0.4)' }}>
                                <PhoneOff size={28} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Messages;
