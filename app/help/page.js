'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useProfileStore } from '@/lib/profileStore';
import Header from '@/components/Header';
import { FaqItem } from '@/components/help/FaqItem';
import { TicketModal } from '@/components/help/TicketModal';
import { TicketStatusModal } from '@/components/help/TicketStatusModal';

// Main Help Page Component
export default function HelpPage() {
    const [openFaq, setOpenFaq] = useState(null);
    const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
    // "Contact Us" / "Send Feedback" links (/help?ticket=new) open the ticket form.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('ticket') === 'new') setIsTicketModalOpen(true);
    }, []);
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

                    <div id="faq" className="max-w-4xl mx-auto mt-16 scroll-mt-24">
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

                    <div id="contact" className="text-center mt-20 p-8 bg-[#18181B] border border-gray-800 rounded-lg max-w-4xl mx-auto shadow-lg shadow-black/20 scroll-mt-24">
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
