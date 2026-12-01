'use client';
// Moved verbatim from app/my-profile/page.js.
import { useState, useEffect, useCallback } from 'react';
import { X, Edit } from 'lucide-react';
import { ErrorComponent } from '@/components/StatusComponents';
import { apiService } from './shared';
import { CustomImage } from './CustomImage';

const EditProfileModal = ({ isOpen, onClose, profile, token, onUpdate }) => {
    const [username, setUsername] = useState(profile?.username || '');
    const [selectedImage, setSelectedImage] = useState(profile?.profileImage || '');
    const [defaultImages, setDefaultImages] = useState([]);
    const [isChoosingImage, setIsChoosingImage] = useState(false);
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [imageLoading, setImageLoading] = useState(false);

    const handleModalErrorClear = () => setError('');

    useEffect(() => {
        if (profile) {
            setUsername(profile.username);
            setSelectedImage(profile.profileImage);
        }
    }, [profile]);

    useEffect(() => {
        if (isOpen && isChoosingImage && defaultImages.length === 0) {
            const fetchImages = async () => {
                try {
                    setImageLoading(true);
                    setError('');
                    const res = await apiService(token).fetchDefaultImages();
                    if (res.success) {
                        setDefaultImages(res.images);
                    } else {
                        setError('Could not load default images.');
                    }
                } catch (err) {
                    setError(err.message);
                } finally {
                    setImageLoading(false);
                }
            };
            fetchImages();
        }
    }, [isOpen, isChoosingImage, token, defaultImages.length]);

    const handleSave = useCallback(async () => {
        if (!token || loading) return;
        setLoading(true);
        setError('');
        try {
            const updates = {};
            if (username.trim() && username !== profile.username) {
                updates.username = username;
            }
            if (selectedImage && selectedImage !== profile.profileImage) {
                updates.profileImage = selectedImage;
            }

            if (Object.keys(updates).length > 0) {
                await onUpdate(updates);
            }
            onClose();
        } catch (err) {
            setError(err.message || "An unknown error occurred.");
        } finally {
            setLoading(false);
        }
    }, [token, loading, username, selectedImage, profile, onUpdate, onClose]);
    
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                handleSave();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, handleSave]);
    
    const handleImageSelect = (imgSrc) => {
        setSelectedImage(imgSrc);
        setIsChoosingImage(false);
    }
    
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#18181B] border border-gray-700 rounded-xl max-w-md w-full p-6 relative max-h-[90vh] overflow-y-auto">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                </button>
                <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>

                {error && <div className="my-4"><ErrorComponent message={error} onRetry={handleModalErrorClear} title="Update Failed" /></div>}

                <div className="space-y-6">
                    <div className="flex flex-col items-center gap-4">
                        <CustomImage 
                            src={selectedImage || `https://placehold.co/128x128/E50914/FFFFFF?text=${(username || ' ').charAt(0)}`} 
                            alt="Profile Avatar"
                            width={128}
                            height={128}
                            className="w-32 h-32 rounded-full border-4 border-gray-600"
                        />
                         <button 
                            onClick={() => setIsChoosingImage(prev => !prev)}
                            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
                        >
                            <Edit className="w-4 h-4" />
                            Change Profile Image
                        </button>
                    </div>

                    {isChoosingImage && (
                        <div className="p-4 bg-gray-900/50 rounded-lg">
                            <h3 className="text-md font-semibold text-white mb-3">Choose an Avatar</h3>
                            {imageLoading ? (
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                                    {[...Array(10)].map((_, i) => <div key={i} className="aspect-square w-full bg-gray-700/50 rounded-full animate-pulse"></div>)}
                                </div>
                            ) : (
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                                    {defaultImages.map((imgSrc, index) => (
                                        <button key={index} onClick={() => handleImageSelect(imgSrc)} className="aspect-square">
                                            <CustomImage 
                                                src={imgSrc} 
                                                alt={`Default avatar ${index + 1}`}
                                                width={80}
                                                height={80}
                                                className={`w-full h-full rounded-full border-2 transition-all ${selectedImage === imgSrc ? 'border-[#E50914]' : 'border-transparent hover:border-gray-500'}`}
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    
                    <div>
                        <label htmlFor="modal-username" className="block text-sm font-medium text-gray-300 mb-1">Username</label>
                        <input 
                            type="text" 
                            id="modal-username" 
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-[#E50914] text-white" 
                        />
                    </div>
                     <div>
                        <label htmlFor="modal-email" className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                        <input 
                            type="email" 
                            id="modal-email" 
                            value={profile?.email || ''} 
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg py-2 px-3 text-gray-400 cursor-not-allowed" 
                            disabled 
                        />
                         <p className="text-xs text-gray-500 mt-1">Email address cannot be changed.</p>
                    </div>
                </div>

                <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-700">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-sm hover:bg-gray-700 transition-colors">
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave}
                        disabled={loading}
                        className="px-5 py-2 bg-[#E50914] text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:bg-gray-600 disabled:cursor-wait"
                    >
                        {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export { EditProfileModal };
