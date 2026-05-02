import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getStorageData, setStorageData, generateId } from '../utils/localStorage';
import { Heart, MessageCircle, MoreHorizontal, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const PostCard = ({ post, onUpdate, onDelete }) => {
    const { currentUser } = useAuth();
    const [author, setAuthor] = useState(null);
    const [isLiked, setIsLiked] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    useEffect(() => {
        const users = getStorageData('users', []);
        const postAuthor = users.find(u => u.id === post.userId);
        setAuthor(postAuthor);
        setIsLiked(post.likes.includes(currentUser.id));
    }, [post, currentUser.id]);

    const handleLike = () => {
        const posts = getStorageData('posts', []);
        const updatedPosts = posts.map(p => {
            if (p.id === post.id) {
                let newLikes = [...p.likes];
                if (isLiked) {
                    newLikes = newLikes.filter(id => id !== currentUser.id);
                } else {
                    newLikes.push(currentUser.id);
                }
                return { ...p, likes: newLikes };
            }
            return p;
        });
        setStorageData('posts', updatedPosts);
        onUpdate();
    };

    const handleCommentSubmit = (e) => {
        e.preventDefault();
        if (!commentText.trim()) return;

        const newComment = {
            id: generateId(),
            userId: currentUser.id,
            text: commentText,
            timestamp: new Date().toISOString()
        };

        const posts = getStorageData('posts', []);
        const updatedPosts = posts.map(p => {
            if (p.id === post.id) {
                const currentComments = p.comments || [];
                return { ...p, comments: [...currentComments, newComment] };
            }
            return p;
        });

        setStorageData('posts', updatedPosts);
        setCommentText('');
        onUpdate();
    };

    const handleDelete = () => {
        if (window.confirm('Are you sure you want to delete this post?')) {
            const posts = getStorageData('posts', []);
            setStorageData('posts', posts.filter(p => p.id !== post.id));
            if (onDelete) onDelete(post.id);
            else onUpdate();
        }
    };

    const timeAgo = (dateStr) => {
        const diff = (new Date() - new Date(dateStr)) / 1000 / 60; // diff in minutes
        if (diff < 1) return 'Just now';
        if (diff < 60) return `${Math.floor(diff)}m`;
        if (diff < 1440) return `${Math.floor(diff / 60)}h`;
        return `${Math.floor(diff / 1440)}d`;
    };

    if (!author) return null;

    return (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                    <img src={author.avatar} alt="avatar" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                    <div>
                        <Link to={`/profile/${author.id}`} style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                            {author.username}
                        </Link>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {timeAgo(post.timestamp)}
                        </div>
                    </div>
                </div>

                {currentUser.id === post.userId && (
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => setShowDropdown(!showDropdown)}
                            style={{ background: 'none', color: 'var(--text-secondary)', padding: '4px' }}
                        >
                            <MoreHorizontal size={20} />
                        </button>
                        {showDropdown && (
                            <div style={{
                                position: 'absolute',
                                right: 0,
                                top: '100%',
                                backgroundColor: 'var(--surface)',
                                border: '1px solid var(--border-light)',
                                borderRadius: '8px',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                zIndex: 10
                            }}>
                                <button
                                    onClick={handleDelete}
                                    style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100px', padding: '8px 12px', background: 'none', color: 'var(--error)' }}
                                >
                                    <Trash2 size={16} /> Delete
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Content */}
            {post.caption && (
                <div style={{ padding: '0 1rem 1rem' }}>
                    <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{post.caption}</p>
                </div>
            )}

            {post.image && (
                <img
                    src={post.image}
                    alt="post"
                    style={{ width: '100%', maxHeight: '500px', objectFit: 'cover' }}
                />
            )}

            {/* Actions */}
            <div style={{ padding: '1rem', borderBottom: showComments ? '1px solid var(--border-light)' : 'none' }}>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                    <button
                        onClick={handleLike}
                        style={{ display: 'flex', gap: '6px', alignItems: 'center', background: 'none', color: isLiked ? 'var(--error)' : 'var(--text-primary)', padding: 0 }}
                    >
                        <Heart size={24} fill={isLiked ? 'var(--error)' : 'none'} />
                    </button>
                    <button
                        onClick={() => setShowComments(!showComments)}
                        style={{ display: 'flex', gap: '6px', alignItems: 'center', background: 'none', color: 'var(--text-primary)', padding: 0 }}
                    >
                        <MessageCircle size={24} />
                    </button>
                </div>
                <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>
                    {post.likes.length} {post.likes.length === 1 ? 'like' : 'likes'}
                </div>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div style={{ padding: '1rem', backgroundColor: 'var(--bg-color)' }}>
                    {post.comments && post.comments.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '1rem' }}>
                            {post.comments.map(comment => {
                                const commentUser = getStorageData('users', []).find(u => u.id === comment.userId);
                                return (
                                    <div key={comment.id} style={{ display: 'flex', gap: '8px' }}>
                                        <span style={{ fontWeight: '600' }}>{commentUser?.username || 'User'}</span>
                                        <span>{comment.text}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <form onSubmit={handleCommentSubmit} style={{ display: 'flex', gap: '8px' }}>
                        <input
                            type="text"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Add a comment..."
                            className="input-field"
                            style={{ backgroundColor: 'var(--surface)', flex: 1 }}
                        />
                        <button type="submit" disabled={!commentText.trim()} style={{ background: 'none', color: 'var(--primary)', fontWeight: '600', opacity: commentText.trim() ? 1 : 0.5 }}>
                            Post
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default PostCard;
