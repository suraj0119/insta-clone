import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getStorageData, setStorageData, generateId } from '../utils/localStorage';
import { Image as ImageIcon, Send, X } from 'lucide-react';

const CreatePost = ({ onPostCreated }) => {
    const { currentUser } = useAuth();
    const [caption, setCaption] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const fileInputRef = useRef(null);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert("Image optimization target exceeded. Please use images smaller than 5MB for localStorage.");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setImageUrl(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!caption.trim() && !imageUrl) return;

        const newPost = {
            id: generateId(),
            userId: currentUser.id,
            caption: caption,
            image: imageUrl,
            timestamp: new Date().toISOString(),
            likes: [],
            comments: []
        };

        const posts = getStorageData('posts', []);
        setStorageData('posts', [newPost, ...posts]);

        setCaption('');
        setImageUrl('');
        if (fileInputRef.current) fileInputRef.current.value = '';

        if (onPostCreated) onPostCreated();
    };

    const removeImage = () => {
        setImageUrl('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="card" style={{ padding: '1.2rem', marginBottom: '1.5rem' }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <img
                        src={getStorageData('users', []).find(u => u.id === currentUser.id)?.avatar || 'https://via.placeholder.com/40'}
                        alt="profile"
                        style={{ width: '45px', height: '45px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <textarea
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        placeholder={`What's on your mind, ${currentUser.username}?`}
                        style={{
                            flex: 1,
                            border: 'none',
                            resize: 'none',
                            marginTop: '10px',
                            backgroundColor: 'transparent',
                            fontSize: '1rem'
                        }}
                        rows={2}
                    />
                </div>

                {/* Hidden file input */}
                <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    style={{ display: 'none' }}
                />

                {/* Image Preview Container */}
                {imageUrl && (
                    <div style={{ position: 'relative', marginTop: '0.5rem', borderRadius: '12px', overflow: 'hidden' }}>
                        <img
                            src={imageUrl}
                            alt="preview"
                            style={{ width: '100%', maxHeight: '400px', objectFit: 'cover', display: 'block' }}
                        />
                        <button
                            type="button"
                            onClick={removeImage}
                            style={{
                                position: 'absolute',
                                top: '10px',
                                right: '10px',
                                backgroundColor: 'rgba(0,0,0,0.6)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                padding: '6px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => fileInputRef.current?.click()}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--border-light)', color: 'var(--text-secondary)' }}
                    >
                        <ImageIcon size={20} color="var(--success)" />
                        Photo/Video
                    </button>

                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '20px' }}
                        disabled={!caption.trim() && !imageUrl}
                    >
                        <Send size={16} />
                        Post
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreatePost;
