'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Menu, X, CheckCircle, Ticket } from 'lucide-react';
import { useProfileStore, apiRequest } from '@/lib/profileStore';
import Header from '@/components/Header'; // Import the shared Header
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

const ChevronDownIcon = (props) => (
<svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
>
    <path d="m6 9 6 6 6-6" />
</svg>
);

// --- NEW Skeleton Components ---
const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gray-800/80 ${className}`} />
);

const TicketListSkeleton = () => (
    <div className="space-y-3 p-2">
        {[...Array(3)].map((_, i) => (
            <div key={i} className="flex justify-between items-center p-4 bg-[#1f1f23] rounded-lg border border-gray-700">
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-48" />
                </div>
                <div className="space-y-2 text-right">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-20" />
                </div>
            </div>
        ))}
    </div>
);


const FaqItem = ({ question, answer, isOpen, onClick }) => {
return (
    <div className="border-b border-gray-800 last:border-b-0">
    <button
        onClick={onClick}
        className="flex w-full items-center justify-between py-5 px-6 text-left focus:outline-none group"
    >
        <h3 className="text-lg font-medium text-gray-200 group-hover:text-[#E50914] transition-colors duration-300">
        {question}
        </h3>
        <motion.div
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.3 }}
        >
        <ChevronDownIcon className="h-6 w-6 text-gray-500" />
        </motion.div>
    </button>
    <AnimatePresence>
        {isOpen && (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
        >
            <p className="text-gray-400 leading-relaxed pb-5 px-6">{answer}</p>
        </motion.div>
        )}
    </AnimatePresence>
    </div>
);
};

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

const TicketStatusModal = ({ isOpen, onClose }) => {
    const [tickets, setTickets] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchTickets = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const response = await apiRequest('/support/my-tickets');
            if (response.success) {
                setTickets(response.tickets);
            } else {
                throw new Error(response.message || 'Failed to fetch tickets.');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isOpen) {
            fetchTickets();
        }
    }, [isOpen, fetchTickets]);

    const getStatusColor = (status) => {
        switch (status) {
            case 'Open': return 'bg-red-500';
            case 'In Progress': return 'bg-yellow-500';
            case 'Closed': return 'bg-green-500';
            default: return 'bg-gray-500';
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 30 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 30 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="bg-[#18181B] border border-gray-700 rounded-xl shadow-2xl w-full max-w-3xl p-6 md:p-8"
                        onClick={(e) => e.stopPropagation()}
                    >
                         <div className="flex items-start justify-between mb-6">
                            <h2 className="text-2xl font-bold text-white">My Support Tickets</h2>
                            <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors p-1 rounded-full hover:bg-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        
                        <div className="max-h-[60vh] overflow-y-auto pr-2">
                            {isLoading ? (
                                <TicketListSkeleton />
                            ) : error ? (
                                <div className="py-8"><ErrorComponent message={error} onRetry={fetchTickets} /></div>
                            ) : tickets.length === 0 ? (
                                <div className="py-8">
                                <NotFoundComponent 
                                    title="No Tickets Found"
                                    message="You haven't submitted any support tickets yet."
                                    actionText="Close"
                                    onAction={onClose}
                                />
                                </div>
                            ) : (
                                <table className="w-full text-sm text-left text-gray-400">
                                    <thead className="text-xs text-gray-300 uppercase bg-gray-800/50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3">Ticket ID</th>
                                            <th scope="col" className="px-6 py-3">Subject</th>
                                            <th scope="col" className="px-6 py-3">Status</th>
                                            <th scope="col" className="px-6 py-3">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tickets.map(ticket => (
                                            <tr key={ticket._id} className="bg-[#1f1f23] border-b border-gray-700 hover:bg-gray-700/50">
                                                <td className="px-6 py-4 font-mono text-[#E50914]">{ticket.ticketId}</td>
                                                <td className="px-6 py-4 text-white">{ticket.subject}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 text-xs rounded-full text-white ${getStatusColor(ticket.status)}`}>
                                                        {ticket.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">{new Date(ticket.createdAt).toLocaleDateString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};


// Main Help Page Component
export default function HelpPage() {
    const [openFaq, setOpenFaq] = useState(null);
    const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
    const { isLoggedIn } = useProfileStore();

    const handleFaqToggle = (index) => {
        setOpenFaq(openFaq === index ? null : index);
    };

    const faqData = {
        "Account Management": [
        { q: "How do I create an account?", a: "To create an account, click the 'Sign Up' button on the homepage. You can register using your email address or by connecting your Google or Twitter account for a faster experience." },
        { q: "How can I reset my password?", a: "If you've forgotten your password, click on the 'Login' button and then select the 'Forgot Password?' link. Enter your registered email address, and we'll send you instructions to reset it." },
        { q: "How do I manage my watchlist?", a: "You can add any anime to your watchlist by clicking the 'Add to Watchlist' button on its page. To view or remove titles, navigate to the 'My Watchlist' section in your profile." },
        ],
        "Streaming & Playback": [
        { q: "What video quality can I stream in?", a: "We offer multiple streaming qualities, from 480p up to 1080p Full HD. You can manually select the quality in the video player settings or set it to 'Auto' to let it adjust based on your internet speed." },
        { q: "Why is the video buffering?", a: "Buffering can be caused by a slow or unstable internet connection. Try lowering the video quality, closing other tabs or applications using bandwidth, or restarting your router. If the problem persists, please check your internet speed." },
        { q: "Are subtitles and dubs available?", a: "Yes! The majority of our library comes with multiple subtitle language options and English dubs where available. You can switch between audio and subtitle tracks directly in the video player." },
        ],
        "Billing & Subscription": [
        { q: "What payment methods do you accept?", a: "We accept all major credit and debit cards, including Visa, MasterCard, and American Express. We also support payments via PayPal for your convenience." },
        { q: "How do I cancel my premium subscription?", a: "You can cancel your subscription at any time. Go to your 'Account Settings', navigate to the 'Subscription' tab, and click the 'Cancel Subscription' button. Your premium benefits will continue until the end of the current billing cycle." },
        { q: "Can I get a refund?", a: "We do not typically offer refunds for subscription fees. However, if you believe there has been a billing error, please contact our support team within 7 days of the charge." },
        ],
    };

    return (
        <div className="bg-[#0B0B0B] text-gray-300 font-sans min-h-screen">
            <Header />
            
            <main className="container mx-auto px-4 py-12 md:py-20">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                >
                    <div className="text-center mb-12">
                        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-white pb-2">
                            Help Center
                        </h1>
                        <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
                            Your one-stop destination for all questions about sakuraTV.
                        </p>
                    </div>

                    <div className="max-w-4xl mx-auto mt-16">
                        {Object.keys(faqData).map((category, index) => (
                            <div key={index} className="mb-12">
                                <h2 className="text-2xl font-semibold text-white border-l-4 border-[#E50914] pl-4 mb-6">
                                    {category}
                                </h2>
                                <div className="bg-[#18181B] border border-gray-800 rounded-xl shadow-lg shadow-black/20 backdrop-blur-sm overflow-hidden">
                                    {faqData[category].map((faq, idx) => (
                                        <FaqItem
                                            key={idx}
                                            question={faq.q}
                                            answer={faq.a}
                                            isOpen={openFaq === `${index}-${idx}`}
                                            onClick={() => handleFaqToggle(`${index}-${idx}`)}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="text-center mt-20 p-8 bg-[#18181B] border border-gray-800 rounded-lg max-w-4xl mx-auto shadow-lg shadow-black/20">
                        <h2 className="text-2xl font-bold text-white">Need further assistance?</h2>
                        <p className="mt-2 text-gray-400">
                            Our support team is ready to help. Raise a new ticket or check the status of your existing ones.
                        </p>
                        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mt-6">
                             <button 
                                onClick={() => setIsTicketModalOpen(true)}
                                className="w-full sm:w-auto bg-[#E50914] hover:bg-red-700 text-white font-bold py-3 px-8 rounded-full transition-all transform hover:scale-105 shadow-lg shadow-red-500/20 hover:shadow-red-500/30">
                                Raise a New Ticket
                            </button>
                            {isLoggedIn && (
                                <button 
                                    onClick={() => setIsStatusModalOpen(true)}
                                    className="w-full sm:w-auto bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-8 rounded-full transition-all transform hover:scale-105">
                                    Check Ticket Status
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>
            </main>

            <TicketModal isOpen={isTicketModalOpen} onClose={() => setIsTicketModalOpen(false)} />
            {isLoggedIn && <TicketStatusModal isOpen={isStatusModalOpen} onClose={() => setIsStatusModalOpen(false)} />}
        </div>
    );
}

