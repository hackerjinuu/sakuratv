'use client';
// Moved verbatim from app/help/page.js.
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { apiRequest } from '@/lib/profileStore';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';
import { TicketListSkeleton } from './TicketListSkeleton';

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

export { TicketStatusModal };
