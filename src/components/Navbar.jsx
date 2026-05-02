import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Home, User, MessageSquare, LogOut, Search, Bell, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getStorageData, setStorageData, generateId } from '../utils/localStorage';

const Navbar = () => {
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showSearchDrop, setShowSearchDrop] = useState(false);
    const [showNotifDrop, setShowNotifDrop] = useState(false);

    const [requestsCache, setRequestsCache] = useState([]);
    const [pendingIncoming, setPendingIncoming] = useState([]);
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

    const searchRef = useRef(null);
    const notifRef = useRef(null);

    const fetchData = () => {
        const friendRequests = getStorageData('friendRequests', []);
        setRequestsCache(friendRequests);

        if (currentUser) {
            setPendingIncoming(friendRequests.filter(r => r.receiverId === currentUser.id && r.status === 'pending'));

            const allMessages = getStorageData('messages', []);
            const unreadTotal = allMessages.filter(m => m.receiverId === currentUser.id && !m.read).length;
            setUnreadMessagesCount(unreadTotal);
        }
    };

    useEffect(() => {
        fetchData();
        const handleStorage = () => fetchData();
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [currentUser]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) setShowSearchDrop(false);
            if (notifRef.current && !notifRef.current.contains(event.target)) setShowNotifDrop(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (searchQuery.trim().length > 0) {
            const allUsers = getStorageData('users', []);
            const results = allUsers.filter(u =>
                u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
                u.fullName.toLowerCase().includes(searchQuery.toLowerCase())
            );
            setSearchResults(results.filter(u => u.id !== currentUser?.id));
            setShowSearchDrop(true);
        } else {
            setSearchResults([]);
            setShowSearchDrop(false);
        }
    }, [searchQuery, currentUser]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleSelectUser = (userId) => {
        setSearchQuery('');
        setShowSearchDrop(false);
        navigate(`/profile/${userId}`);
    };

    const handleSendRequest = (e, targetUserId) => {
        e.stopPropagation();
        let fr = getStorageData('friendRequests', []);
        fr.push({ id: generateId(), senderId: currentUser.id, receiverId: targetUserId, status: 'pending', timestamp: new Date().toISOString() });
        setStorageData('friendRequests', fr);
        fetchData();
        window.dispatchEvent(new Event('storage'));
    };

    const handleAcceptRequest = (e, reqId) => {
        e.stopPropagation();
        let fr = getStorageData('friendRequests', []);
        fr = fr.map(req => req.id === reqId ? { ...req, status: 'accepted' } : req);
        setStorageData('friendRequests', fr);
        fetchData();
        window.dispatchEvent(new Event('storage'));
    };

    const handleRejectRequest = (e, reqId) => {
        e.stopPropagation();
        let fr = getStorageData('friendRequests', []);
        fr = fr.filter(req => req.id !== reqId);
        setStorageData('friendRequests', fr);
        fetchData();
        window.dispatchEvent(new Event('storage'));
    };

    const handleMessageUser = (e, targetUserId) => {
        e.stopPropagation();
        setShowSearchDrop(false);
        setSearchQuery('');
        navigate('/messages');
    };

    const getRelationshipStatus = (targetUserId) => {
        const isSender = requestsCache.find(r => r.senderId === currentUser.id && r.receiverId === targetUserId);
        const isReceiver = requestsCache.find(r => r.receiverId === currentUser.id && r.senderId === targetUserId);

        if (isSender) return isSender.status === 'accepted' ? 'friends' : 'pending_sent';
        if (isReceiver) return isReceiver.status === 'accepted' ? 'friends' : 'pending_received';
        return 'none';
    };

    const NavItem = ({ to, icon: Icon, badgeCount }) => {
        const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));
        return (
            <Link
                to={to}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    position: 'relative',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-primary)',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    transition: 'all 0.2s',
                    transform: isActive ? 'scale(1.05)' : 'scale(1)'
                }}
                onMouseOver={(e) => !isActive && (e.currentTarget.style.backgroundColor = 'var(--border-light)')}
                onMouseOut={(e) => !isActive && (e.currentTarget.style.backgroundColor = 'transparent')}
            >
                <Icon size={26} strokeWidth={isActive ? 2.5 : 2} fill={isActive && to === '/' ? 'black' : 'none'} />
                {badgeCount > 0 && (
                    <span style={{ position: 'absolute', top: '2px', right: '4px', backgroundColor: '#ef4444', color: 'white', fontSize: '0.65rem', fontWeight: 'bold', width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white' }}>
                        {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                )}
            </Link>
        );
    };

    return (
        <nav style={{
            position: 'sticky',
            top: 0,
            backgroundColor: 'var(--surface)',
            borderBottom: '1px solid var(--border-light)',
            padding: '0 1rem',
            height: '65px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 100,
        }}>
            <div style={{ maxWidth: '975px', width: '100%', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Link to="/" style={{ fontSize: '1.6rem', fontFamily: 'Comic Sans MS, cursive, sans-serif', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                    InstaClone
                </Link>

                {currentUser && (
                    <>
                        <div ref={searchRef} style={{ position: 'relative', flex: '0 1 300px', margin: '0 1rem', display: 'flex', justifyContent: 'center' }}>
                            <div style={{ position: 'relative', width: '100%' }}>
                                <Search size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                <input
                                    type="text"
                                    placeholder="Search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onFocus={() => searchQuery.trim() && setShowSearchDrop(true)}
                                    style={{ width: '100%', padding: '8px 16px 8px 38px', borderRadius: '8px', border: 'none', backgroundColor: '#efefef', outline: 'none', fontSize: '1rem', color: 'var(--text-primary)' }}
                                />
                            </div>

                            {/* Search Dropdown */}
                            {showSearchDrop && (
                                <div style={{ position: 'absolute', top: '120%', left: '-10%', width: '120%', backgroundColor: 'var(--surface)', borderRadius: '6px', boxShadow: '0 0 5px rgba(0,0,0,0.0975)', border: '1px solid var(--border)', maxHeight: '350px', overflowY: 'auto', zIndex: 200 }}>
                                    {searchResults.length > 0 ? (
                                        searchResults.map(user => {
                                            const rel = getRelationshipStatus(user.id);
                                            return (
                                                <div key={user.id} onClick={() => handleSelectUser(user.id)} className="user-list-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '12px', cursor: 'pointer' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
                                                        <div className="ig-avatar-ring">
                                                            <img src={user.avatar} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                                                        </div>
                                                        <div style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                                            <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{user.username}</div>
                                                            <div style={{ fontWeight: '400', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{user.fullName}</div>
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                                                        {rel === 'none' && (
                                                            <button onClick={(e) => handleSendRequest(e, user.id)} style={{ padding: '6px 16px', borderRadius: '8px', backgroundColor: '#0095f6', color: 'white', fontWeight: '600', fontSize: '0.85rem', border: 'none', cursor: 'pointer' }}>Follow</button>
                                                        )}
                                                        {rel === 'pending_sent' && (
                                                            <button disabled style={{ padding: '6px 16px', borderRadius: '8px', backgroundColor: '#efefef', color: 'var(--text-primary)', fontWeight: '600', fontSize: '0.85rem', border: 'none' }}>Requested</button>
                                                        )}
                                                        {rel === 'friends' && (
                                                            <button onClick={(e) => handleMessageUser(e, user.id)} style={{ padding: '6px 16px', borderRadius: '8px', backgroundColor: '#efefef', color: 'var(--text-primary)', fontWeight: '600', fontSize: '0.85rem', border: 'none', cursor: 'pointer' }}>Message</button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No results found.</div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <NavItem to="/" icon={Home} />
                            <NavItem to="/messages" icon={MessageSquare} badgeCount={unreadMessagesCount} />

                            {/* Notifications Dropdown */}
                            <div ref={notifRef} style={{ position: 'relative', display: 'flex' }}>
                                <button
                                    onClick={() => setShowNotifDrop(!showNotifDrop)}
                                    style={{ display: 'flex', alignItems: 'center', padding: '8px 4px', background: 'none', color: 'var(--text-primary)', position: 'relative' }}
                                >
                                    <Bell size={26} strokeWidth={showNotifDrop ? 2.5 : 2} fill={showNotifDrop ? 'black' : 'none'} />
                                    {pendingIncoming.length > 0 && (
                                        <span style={{ position: 'absolute', top: '4px', right: '4px', backgroundColor: '#ef4444', border: '2px solid white', width: '10px', height: '10px', borderRadius: '50%' }}></span>
                                    )}
                                </button>
                                {showNotifDrop && (
                                    <div style={{ position: 'absolute', top: '120%', right: '-50px', width: '380px', backgroundColor: 'var(--surface)', borderRadius: '6px', boxShadow: '0 0 5px rgba(0,0,0,0.0975)', border: '1px solid var(--border)', maxHeight: '350px', overflowY: 'auto', zIndex: 200 }}>
                                        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 'bold' }}>Notifications</div>
                                        {pendingIncoming.length > 0 ? (
                                            pendingIncoming.map(req => {
                                                const senderUser = getStorageData('users', []).find(u => u.id === req.senderId);
                                                if (!senderUser) return null;
                                                return (
                                                    <div key={req.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px' }}>
                                                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                                            <img src={senderUser.avatar} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                                                            <div>
                                                                <span style={{ fontWeight: '600', marginRight: '4px' }}>{senderUser.username}</span>
                                                                <span>requested to follow you.</span>
                                                            </div>
                                                        </div>
                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                            <button onClick={(e) => handleAcceptRequest(e, req.id)} style={{ padding: '6px 16px', borderRadius: '8px', backgroundColor: '#0095f6', color: 'white', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}>Confirm</button>
                                                        </div>
                                                    </div>
                                                )
                                            })
                                        ) : (
                                            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Activity On Your Posts</div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <Link to={`/profile/${currentUser.id}`} style={{ marginLeft: '12px' }}>
                                <img src={getStorageData('users', []).find(u => u.id === currentUser.id)?.avatar} style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover', border: location.pathname.startsWith('/profile') ? '1px solid var(--text-primary)' : '1px solid transparent' }} />
                            </Link>

                            <button
                                onClick={handleLogout}
                                style={{ display: 'flex', alignItems: 'center', color: 'var(--text-primary)', padding: '8px', background: 'none' }}
                            >
                                <LogOut size={24} />
                            </button>
                        </div>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
