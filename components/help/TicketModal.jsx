'use client';
// Moved verbatim from app/help/page.js.
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle } from 'lucide-react';
import { apiRequest } from '@/lib/profileStore';

const TicketModal = ({ isOpen, onClose }) => {
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedTicket, setSubmittedTicket] = useState(null);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const response = await apiRequest('/support/tickets', {
                method: 'POST',
                body: JSON.stringify({ subject, description }),
            });

            if (!response.success || !response.ticket) {
                throw new Error(response.message || 'Failed to submit ticket.');
            }
            
            setSubmittedTicket(response.ticket);
            setIsSubmitted(true);
            setSubject('');
            setDescription('');

        } catch (err) {
            setError(err.message);
        }
    };
    
    const handleClose = () => {
        setTimeout(() => {
            setIsSubmitted(false);
            setError('');
            setSubmittedTicket(null);
        }, 300);
        onClose();
    };


    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
                    onClick={handleClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 30 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 30 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="bg-[#18181B] border border-gray-700 rounded-xl shadow-2xl w-full max-w-lg p-6 md:p-8"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {isSubmitted && submittedTicket ? (
                            <div className="text-center">
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
                                >
                                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                                </motion.div>
                                <h2 className="text-2xl font-bold text-white">Ticket Submitted!</h2>
                                
                                <div className="mt-4 text-left bg-gray-800/50 p-4 rounded-lg border border-gray-700 max-w-sm mx-auto">
                                    <p className="text-gray-300 text-sm">
                                        <span className="font-semibold">Ticket ID:</span> 
                                        <span className="font-mono ml-2 text-[#E50914]">{submittedTicket.ticketId}</span>
                                    </p>
                                    <p className="text-gray-300 text-sm mt-2">
                                        <span className="font-semibold">Status:</span> 
                                        <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">{submittedTicket.status}</span>
                                    </p>
                                </div>

                                <p className="text-gray-400 mt-4 max-w-sm mx-auto text-sm">
                                    Our support agents will review your request and get back to you shortly.
                                </p>

                                <button
                                    onClick={handleClose}
                                    className="mt-6 bg-[#E50914] hover:bg-red-700 text-white font-bold py-2 px-8 rounded-lg transition-all transform hover:scale-105"
                                >
                                    Close
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-start justify-between mb-6">
                                    <h2 className="text-2xl font-bold text-white">Raise a Support Ticket</h2>
                                    <button onClick={handleClose} className="text-gray-500 hover:text-white transition-colors p-1 rounded-full hover:bg-gray-700">
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>
                                <form onSubmit={handleSubmit}>
                                    <div className="mb-4">
                                        <label htmlFor="subject" className="block text-sm font-medium text-gray-400 mb-2">Subject</label>
                                        <input
                                            type="text"
                                            id="subject"
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            required
                                            className="w-full px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#E50914]"
                                            placeholder="e.g., Video playback issue"
                                        />
                                    </div>
                                    <div className="mb-6">
                                        <label htmlFor="description" className="block text-sm font-medium text-gray-400 mb-2">Description</label>
                                        <textarea
                                            id="description"
                                            rows="5"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            required
                                            className="w-full px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#E50914]"
                                            placeholder="Please describe your issue in detail..."
                                        ></textarea>
                                    </div>
                                    {error && <p className="text-red-500 text-sm mb-4 text-center">{error}</p>}
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            className="bg-[#E50914] hover:bg-red-700 text-white font-bold py-2 px-6 rounded-lg transition-all transform hover:scale-105"
                                        >
                                            Submit Ticket
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export { TicketModal };
