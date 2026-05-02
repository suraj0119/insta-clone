import React, { useState, useEffect } from 'react';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import { getStorageData } from '../utils/localStorage';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Home = () => {
    const { currentUser } = useAuth();
    const [posts, setPosts] = useState([]);
    const [onlineFriends, setOnlineFriends] = useState([]);

    const fetchData = () => {
        // Sort posts by newest
        const storedPosts = getStorageData('posts', []);
        storedPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setPosts(storedPosts);

        // Get Friends to simulate online sidebar
        const friendRequests = getStorageData('friendRequests', []);
        const acceptedFriendsIds = friendRequests
            .filter(r => r.status === 'accepted' && (r.senderId === currentUser.id || r.receiverId === currentUser.id))
            .map(r => r.senderId === currentUser.id ? r.receiverId : r.senderId);

        const users = getStorageData('users', []);
        const friendsProfiles = users.filter(u => acceptedFriendsIds.includes(u.id));
        setOnlineFriends(friendsProfiles);
    };

    useEffect(() => {
        fetchData();
        window.addEventListener('storage', fetchData);
        return () => window.removeEventListener('storage', fetchData);
    }, [currentUser]);

    return (
        <div style={{ display: 'flex', gap: '2rem', maxWidth: '1200px', margin: '0 auto', paddingBottom: '2rem' }}>

            {/* Left Main - Feed */}
            <div style={{ flex: '1', maxWidth: '680px', margin: '0 auto' }}>
                <CreatePost onPostCreated={fetchData} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {posts.length > 0 ? (
                        posts.map(post => (
                            <PostCard
                                key={post.id}
                                post={post}
                                onUpdate={fetchData}
                                onDelete={fetchData}
                            />
                        ))
                    ) : (
                        <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
                            <h2>No posts yet</h2>
                            <p>Be the first to share something!</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Sidebar - Online Friends */}
            <div style={{ width: '320px', display: 'none' }} className="right-sidebar">
                <div style={{ position: 'sticky', top: '85px' }}>
                    <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '1rem', fontWeight: '600' }}>Contacts (Online)</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        {onlineFriends.length > 0 ? (
                            onlineFriends.map(friend => (
                                <Link to={`/messages`} key={friend.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', borderRadius: '10px', color: 'var(--text-primary)' }} className="user-list-item">
                                    <div style={{ position: 'relative' }}>
                                        <img src={friend.avatar} alt="avatar" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                                        <span style={{ position: 'absolute', bottom: '0', right: '0', width: '12px', height: '12px', backgroundColor: 'var(--success)', borderRadius: '50%', border: '2px solid var(--surface)' }}></span>
                                    </div>
                                    <span style={{ fontWeight: '500', fontSize: '0.95rem' }}>{friend.username}</span>
                                </Link>
                            ))
                        ) : (
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', padding: '0 8px' }}>
                                No friends add yet. Send requests to start chatting!
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
        @media (min-width: 1024px) {
          .right-sidebar { display: block !important; }
        }
      `}</style>
        </div>
    );
};

export default Home;
