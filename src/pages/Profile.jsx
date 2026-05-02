import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getStorageData, setStorageData, generateId } from '../utils/localStorage';
import { Settings, X } from 'lucide-react';

const Profile = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const { currentUser, login } = useAuth();

    const [profileUser, setProfileUser] = useState(null);
    const [userPosts, setUserPosts] = useState([]);
    const [stats, setStats] = useState({ friends: 0, posts: 0 });
    const [relation, setRelation] = useState('none');

    // Edit Modal State
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({ fullName: '', bio: '', avatar: '' });
    const [newAvatarUrl, setNewAvatarUrl] = useState('');
    const fileInputRef = useRef(null);

    // List Modal State
    const [listModalType, setListModalType] = useState(null);
    const [listUsers, setListUsers] = useState([]);

    const loadProfile = () => {
        const users = getStorageData('users', []);
        const user = users.find(u => u.id === userId);
        setProfileUser(user);

        if (user) {
            setEditForm({ fullName: user.fullName, bio: user.bio, avatar: user.avatar });
            setNewAvatarUrl('');

            const allPosts = getStorageData('posts', []);
            const p = allPosts.filter(post => post.userId === userId).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            setUserPosts(p);

            const friendRequests = getStorageData('friendRequests', []);
            const friends = friendRequests.filter(f => f.status === 'accepted' && (f.senderId === userId || f.receiverId === userId)).length;

            setStats({
                friends,
                posts: p.length
            });

            const isSender = friendRequests.find(r => r.senderId === currentUser.id && r.receiverId === userId);
            const isReceiver = friendRequests.find(r => r.receiverId === currentUser.id && r.senderId === userId);

            if (isSender) setRelation(isSender.status === 'accepted' ? 'friends' : 'pending_sent');
            else if (isReceiver) setRelation(isReceiver.status === 'accepted' ? 'friends' : 'pending_received');
            else setRelation('none');
        }
    };

    useEffect(() => {
        loadProfile();
        const handleStorage = () => loadProfile();
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [userId, currentUser.id]);

    const handleSendRequest = () => {
        let fr = getStorageData('friendRequests', []);
        fr.push({ id: generateId(), senderId: currentUser.id, receiverId: userId, status: 'pending', timestamp: new Date().toISOString() });
        setStorageData('friendRequests', fr);
        window.dispatchEvent(new Event('storage'));
    };

    const handleAcceptRequest = () => {
        let fr = getStorageData('friendRequests', []);
        const target = fr.find(r => r.receiverId === currentUser.id && r.senderId === userId);
        if (target) {
            fr = fr.map(req => req.id === target.id ? { ...req, status: 'accepted' } : req);
            setStorageData('friendRequests', fr);
            window.dispatchEvent(new Event('storage'));
        }
    };

    const handleUnfriend = () => {
        if (!window.confirm("Are you sure you want to remove this friend?")) return;
        let fr = getStorageData('friendRequests', []);
        fr = fr.filter(r => !((r.senderId === currentUser.id && r.receiverId === userId) || (r.senderId === userId && r.receiverId === currentUser.id)));
        setStorageData('friendRequests', fr);
        window.dispatchEvent(new Event('storage'));
    };

    const handleEditSubmit = (e) => {
        e.preventDefault();
        const users = getStorageData('users', []);
        const updatedUser = {
            ...profileUser,
            fullName: editForm.fullName,
            bio: editForm.bio,
            avatar: newAvatarUrl || profileUser.avatar
        };

        const newUsers = users.map(u => u.id === currentUser.id ? updatedUser : u);
        setStorageData('users', newUsers);

        const { password: _, ...userSession } = updatedUser;
        login(userSession);

        window.dispatchEvent(new Event('storage'));
        setIsEditing(false);
    };

    const handleAvatarSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert("Image optimization target exceeded. Please use images smaller than 5MB.");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => setNewAvatarUrl(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handleOpenList = (type) => {
        const friendRequests = getStorageData('friendRequests', []);
        const userIds = friendRequests
            .filter(f => f.status === 'accepted' && (f.senderId === userId || f.receiverId === userId))
            .map(r => r.senderId === userId ? r.receiverId : r.senderId);

        const allUsers = getStorageData('users', []);
        setListUsers(allUsers.filter(u => userIds.includes(u.id)));
        setListModalType(type);
    };

    if (!profileUser) return <div style={{ textAlign: 'center', marginTop: '2rem' }}>User not found</div>;

    return (
        <div className="animate-fade-in" style={{ maxWidth: '975px', margin: '0 auto', padding: '30px 20px' }}>

            {/* Profile Header */}
            <div style={{ display: 'flex', gap: '5rem', marginBottom: '44px', alignItems: 'flex-start', padding: '0 2rem' }}>
                <div className="ig-avatar-ring">
                    <img
                        src={profileUser.avatar}
                        alt="avatar"
                        style={{ width: '150px', height: '150px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                </div>

                <div style={{ flex: 1, paddingTop: '10px' }}>
                    <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', marginBottom: '1.2rem', flexWrap: 'wrap' }}>
                        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '400', flexShrink: 0 }}>{profileUser.username}</h2>

                        {currentUser.id === userId ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <button onClick={() => setIsEditing(true)} className="btn-secondary">Edit profile</button>
                                <button className="btn-secondary" style={{ padding: '6px' }}><Settings size={20} /></button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {relation === 'none' && <button onClick={handleSendRequest} className="btn-primary">Follow</button>}
                                {relation === 'pending_sent' && <button disabled className="btn-secondary">Requested</button>}
                                {relation === 'pending_received' && <button onClick={handleAcceptRequest} className="btn-primary" style={{ backgroundColor: 'var(--primary)' }}>Accept Request</button>}
                                {relation === 'friends' && (
                                    <>
                                        <button onClick={() => navigate('/messages')} className="btn-secondary">Message</button>
                                        <button onClick={handleUnfriend} className="btn-secondary">Following</button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    <div style={{ display: 'flex', gap: '2.5rem', marginBottom: '1.2rem', fontSize: '1rem' }}>
                        <div><span style={{ fontWeight: '600' }}>{stats.posts}</span> posts</div>
                        <div onClick={() => stats.friends > 0 && handleOpenList('followers')} style={{ cursor: stats.friends > 0 ? 'pointer' : 'default' }}><span style={{ fontWeight: '600' }}>{stats.friends}</span> followers</div>
                        <div onClick={() => stats.friends > 0 && handleOpenList('following')} style={{ cursor: stats.friends > 0 ? 'pointer' : 'default' }}><span style={{ fontWeight: '600' }}>{stats.friends}</span> following</div>
                    </div>

                    <div>
                        <h4 style={{ margin: '0 0 4px', fontWeight: 'bold', fontSize: '0.95rem' }}>{profileUser.fullName}</h4>
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{profileUser.bio || "Welcome to my profile"}</p>
                    </div>
                </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                <div style={{ padding: '15px 0', borderTop: '1px solid var(--text-primary)', textTransform: 'uppercase', fontSize: '12px', fontWeight: '600', letterSpacing: '1px' }}>
                    Posts
                </div>
            </div>

            {/* Grid of Posts */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                {userPosts.map(post => (
                    <div key={post.id} style={{ position: 'relative', aspectRatio: '1', backgroundColor: 'var(--border-light)', overflow: 'hidden' }}>
                        {post.image ? (
                            <img
                                src={post.image}
                                alt="post"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center', backgroundColor: '#fafafa' }}>
                                <p style={{ color: 'var(--text-primary)', wordBreak: 'break-word', margin: 0, fontWeight: '500', fontSize: '0.9rem' }}>{post.caption}</p>
                            </div>
                        )}
                        <div className="post-overlay" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.3)', opacity: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: '1.2rem', gap: '20px', transition: 'opacity 0.2s', cursor: 'pointer' }} onMouseOver={(e) => e.currentTarget.style.opacity = 1} onMouseOut={(e) => e.currentTarget.style.opacity = 0}>
                            <span>♥ {post.likes?.length || 0}</span>
                            <span>💬 {post.comments?.length || 0}</span>
                        </div>
                    </div>
                ))}
            </div>

            {userPosts.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '4rem' }}>
                    No posts shared yet.
                </div>
            )}

            {/* Edit Profile Modal */}
            {isEditing && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div style={{ borderBottom: '1px solid var(--border)', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 'bold' }}>
                            <span>Edit profile</span>
                            <button onClick={() => setIsEditing(false)} style={{ background: 'none' }}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleEditSubmit} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                <img src={newAvatarUrl || editForm.avatar} style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover' }} />
                                <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-primary" style={{ backgroundColor: '#0095f6' }}>Change photo</button>
                                <input type="file" ref={fileInputRef} onChange={handleAvatarSelect} accept="image/*" style={{ display: 'none' }} />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>Name</label>
                                <input
                                    type="text"
                                    value={editForm.fullName}
                                    onChange={(e) => setEditForm(f => ({ ...f, fullName: e.target.value }))}
                                    className="input-field"
                                    placeholder="Full Name"
                                    required
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>Bio</label>
                                <textarea
                                    value={editForm.bio}
                                    onChange={(e) => setEditForm(f => ({ ...f, bio: e.target.value }))}
                                    className="input-field"
                                    placeholder="Write a bio..."
                                    rows={3}
                                />
                            </div>

                            <button type="submit" className="btn-primary" style={{ marginTop: '8px' }}>Submit</button>
                        </form>
                    </div>
                </div>
            )}

            {/* Network List Modal */}
            {listModalType && (
                <div className="modal-overlay" onClick={() => setListModalType(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{ height: '400px', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ borderBottom: '1px solid var(--border)', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 'bold', textTransform: 'capitalize' }}>
                            <span style={{ margin: 'auto', fontSize: '1rem', color: 'var(--text-primary)' }}>{listModalType}</span>
                            <button onClick={() => setListModalType(null)} style={{ background: 'none' }}><X size={20} color="var(--text-primary)" /></button>
                        </div>
                        <div style={{ flex: 1, overflowY: 'auto' }}>
                            {listUsers.map(u => (
                                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', cursor: 'pointer' }} onClick={() => { setListModalType(null); navigate(`/profile/${u.id}`); }}>
                                    <div className="ig-avatar-ring">
                                        <img src={u.avatar} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{u.username}</div>
                                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{u.fullName}</div>
                                    </div>
                                </div>
                            ))}
                            {listUsers.length === 0 && (
                                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>No {listModalType} found.</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Profile;
