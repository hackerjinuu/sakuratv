"use client";
// Help Center Page Component
import React, { useState, useEffect } from 'react';

const HelpCenter = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [expandedFAQ, setExpandedFAQ] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { id: 1, text: '👋 Hi! How can I help you today?', sender: 'bot' }
  ]);
  const [chatInput, setChatInput] = useState('');
  // State for controlling the mobile navigation menu
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const faqs = [
    {
      id: 1,
      category: 'account',
      question: 'How do I create an account?',
      answer: 'Click "Sign Up" and fill out the registration form with your email and password. You\'ll receive a verification email to activate your account.'
    },
    {
      id: 2,
      category: 'account',
      question: 'How do I reset my password?',
      answer: 'Go to the login page and click "Forgot Password". Enter your email and we\'ll send you a reset link.'
    },
    {
      id: 3,
      category: 'billing',
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards, PayPal, and bank transfers for enterprise accounts.'
    },
    {
      id: 4,
      category: 'billing',
      question: 'why use a vpn for running sakuraTV?',
      answer: 'Go to Account Settings > Billing and click "Cancel Subscription". Your access continues until the end of your billing period.'
    },
    {
      id: 5,
      category: 'technical',
      question: 'Why is the site loading slowly?',
      answer: 'Try clearing your browser cache, disabling extensions, or checking your internet connection. Contact support if issues persist.'
    },
    {
      id: 6,
      category: 'technical',
      question: 'Which browsers are supported?',
      answer: 'We support the latest versions of Chrome, Firefox, Safari, and Edge. Internet Explorer is not supported.'
    }
  ];

  const filteredFAQs = faqs.filter(faq => {
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const toggleFAQ = (id) => {
    setExpandedFAQ(expandedFAQ === id ? null : id);
  };

  const filterFAQ = (category) => {
    setActiveCategory(category);
  };

  const toggleChat = () => {
    setChatOpen(!chatOpen);
  };

  const handleChatInput = (e) => {
    if (e.key === 'Enter') {
      const message = chatInput.trim();
      if (message) {
        const newMessage = {
          id: chatMessages.length + 1,
          text: message,
          sender: 'user'
        };
        setChatMessages([...chatMessages, newMessage]);
        setChatInput('');
        
        // Simulate bot response
        setTimeout(() => {
          const botResponse = {
            id: chatMessages.length + 2,
            text: 'Thanks for your message! A support agent will respond shortly.',
            sender: 'bot'
          };
          setChatMessages(prev => [...prev, botResponse]);
        }, 1000);
      }
    }
  };

  const openTicket = () => {
    alert('Redirecting to support ticket form...');
  };

  const openGuides = () => {
    alert('Opening user guides...');
  };

  const scrollToFAQ = () => {
    document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Close mobile menu when chat is opened
  useEffect(() => {
    if (chatOpen && isMenuOpen) {
      setIsMenuOpen(false);
    }
  }, [chatOpen, isMenuOpen]);

  return (
    <div className="font-sans bg-black text-white leading-relaxed">
      {/* Header */}
      <header className="bg-zinc-900 border-b border-red-500/20 py-4 sticky top-0 z-[100]">
        <nav className="max-w-6xl mx-auto px-4 sm:px-8 flex justify-between items-center">
          <a href="/"><div className="text-2xl font-semibold text-red-600">SakuraTV</div></a>
          
          {/* Desktop Navigation */}
          <ul className="hidden md:flex gap-8 list-none">
            <li><a href="/" className="text-white no-underline transition-colors duration-200 hover:text-red-600">Home</a></li>
            <li><a href="#faq" className="text-white no-underline transition-colors duration-200 hover:text-red-600">FAQ</a></li>
            <li><a href="#contact" className="text-white no-underline transition-colors duration-200 hover:text-red-600">Contact</a></li>
            <li><a href="#guides" className="text-white no-underline transition-colors duration-200 hover:text-red-600">Guides</a></li>
          </ul>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-white z-[110]" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            )}
          </button>
        </nav>
        
        {/* Mobile Navigation Menu */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 w-full bg-zinc-900/95 backdrop-blur-sm z-[99]">
            <ul className="flex flex-col items-center gap-4 list-none p-8">
              <li><a href="/" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-600" onClick={() => setIsMenuOpen(false)}>Home</a></li>
              <li><a href="#faq" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-600" onClick={() => setIsMenuOpen(false)}>FAQ</a></li>
              <li><a href="#contact" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-600" onClick={() => setIsMenuOpen(false)}>Contact</a></li>
              <li><a href="#guides" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-600" onClick={() => setIsMenuOpen(false)}>Guides</a></li>
            </ul>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8">
        {/* Hero */}
        <section className="text-center py-12 md:py-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-red-600">How can we help?</h1>
          <p className="text-base md:text-lg text-gray-400 mb-8">Search our knowledge base or contact support</p>
          
          <div className="relative max-w-2xl mx-auto">
            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">🔍</span>
            <input 
              type="text" 
              className="w-full py-4 pl-12 pr-4 bg-zinc-900 border border-red-500/20 rounded-lg text-white text-base outline-none transition-colors duration-200 focus:border-red-600"
              placeholder="Search for answers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </section>

        {/* Quick Actions */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 my-12 md:my-16">
          <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-red-600 hover:shadow-[0_8px_25px_rgba(220,38,38,0.15)]" onClick={scrollToFAQ}>
            <div className="text-4xl text-red-600 mb-4">❓</div>
            <h3 className="text-xl font-semibold mb-2">FAQ</h3>
            <p className="text-gray-400 text-sm">Common questions and answers</p>
          </div>
          
          <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-red-600 hover:shadow-[0_8px_25px_rgba(220,38,38,0.15)]" onClick={openTicket}>
            <div className="text-4xl text-red-600 mb-4">🎫</div>
            <h3 className="text-xl font-semibold mb-2">Support Ticket</h3>
            <p className="text-gray-400 text-sm">Submit a detailed request</p>
          </div>
          
          <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-red-600 hover:shadow-[0_8px_25px_rgba(220,38,38,0.15)]" onClick={toggleChat}>
            <div className="text-4xl text-red-600 mb-4">💬</div>
            <h3 className="text-xl font-semibold mb-2">Live Chat</h3>
            <p className="text-gray-400 text-sm">Get instant help</p>
          </div>
          
          <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-red-600 hover:shadow-[0_8px_25px_rgba(220,38,38,0.15)]" onClick={openGuides}>
            <div className="text-4xl text-red-600 mb-4">📚</div>
            <h3 className="text-xl font-semibold mb-2">Guides</h3>
            <p className="text-gray-400 text-sm">Step-by-step tutorials</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="my-12 md:my-16" id="faq">
          <h2 className="text-3xl font-semibold text-center mb-12 text-red-600">Frequently Asked Questions</h2>
          
          <div className="flex gap-2 mb-8 flex-wrap justify-center">
            <button 
              className={`px-4 py-2 border rounded-2xl cursor-pointer transition-all duration-200 ${activeCategory === 'all' ? 'bg-red-600 border-red-600' : 'bg-transparent border-red-500/20 hover:bg-red-600 hover:border-red-600'} text-white`}
              onClick={() => filterFAQ('all')}
            >
              All
            </button>
            <button 
              className={`px-4 py-2 border rounded-2xl cursor-pointer transition-all duration-200 ${activeCategory === 'account' ? 'bg-red-600 border-red-600' : 'bg-transparent border-red-500/20 hover:bg-red-600 hover:border-red-600'} text-white`}
              onClick={() => filterFAQ('account')}
            >
              Account
            </button>
            <button 
              className={`px-4 py-2 border rounded-2xl cursor-pointer transition-all duration-200 ${activeCategory === 'billing' ? 'bg-red-600 border-red-600' : 'bg-transparent border-red-500/20 hover:bg-red-600 hover:border-red-600'} text-white`}
              onClick={() => filterFAQ('billing')}
            >
              Billing
            </button>
            <button 
              className={`px-4 py-2 border rounded-2xl cursor-pointer transition-all duration-200 ${activeCategory === 'technical' ? 'bg-red-600 border-red-600' : 'bg-transparent border-red-500/20 hover:bg-red-600 hover:border-red-600'} text-white`}
              onClick={() => filterFAQ('technical')}
            >
              Technical
            </button>
          </div>
          
          <div className="grid gap-4">
            {filteredFAQs.map((faq) => (
              <div key={faq.id} className="bg-zinc-900 border border-red-500/20 rounded-lg overflow-hidden">
                <div 
                  className="p-6 cursor-pointer flex justify-between items-center transition-colors duration-200 hover:bg-red-500/5"
                  onClick={() => toggleFAQ(faq.id)}
                >
                  <h3 className="text-base font-medium">{faq.question}</h3>
                  <span className={`text-red-600 transition-transform duration-200 ${expandedFAQ === faq.id ? 'rotate-180' : ''}`}>▼</span>
                </div>
                <div className={`px-6 overflow-hidden transition-all duration-300 text-gray-400 ${expandedFAQ === faq.id ? 'max-h-48 pb-6' : 'max-h-0'}`}>
                  <p>{faq.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section className="my-12 md:my-16" id="contact">
          <h2 className="text-3xl font-semibold text-center mb-12 text-red-600">Contact Support</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-8">
            <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center">
              <div className="text-4xl text-red-600 mb-4">📧</div>
              <h3 className="text-xl font-semibold mb-2">Email</h3>
              <p className="text-gray-400 mb-6">Response within 24 hours</p>
              <a href="mailto:support@example.com" className="bg-red-600 text-white border-none py-3 px-6 rounded-md cursor-pointer transition-colors duration-200 hover:bg-red-700 no-underline inline-block">Send Email</a>
            </div>
            
            <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center">
              <div className="text-4xl text-red-600 mb-4">📞</div>
              <h3 className="text-xl font-semibold mb-2">Phone</h3>
              <p className="text-gray-400 mb-6">Mon-Fri, 9AM-6PM</p>
              <a href="tel:+1234567890" className="bg-red-600 text-white border-none py-3 px-6 rounded-md cursor-pointer transition-colors duration-200 hover:bg-red-700 no-underline inline-block">Call Now</a>
            </div>
            
            <div className="bg-zinc-900 border border-red-500/20 rounded-lg p-6 md:p-8 text-center">
              <div className="text-4xl text-red-600 mb-4">💬</div>
              <h3 className="text-xl font-semibold mb-2">Live Chat</h3>
              <p className="text-gray-400 mb-6">Available 24/7</p>
              <button className="bg-red-600 text-white border-none py-3 px-6 rounded-md cursor-pointer transition-colors duration-200 hover:bg-red-700" onClick={toggleChat}>Start Chat</button>
            </div>
          </div>
        </section>
      </main>

      {/* Chat Widget */}
      <div className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8 z-[1000]">
        <button 
          className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-red-600 border-none text-white text-3xl flex items-center justify-center cursor-pointer shadow-[0_4px_20px_rgba(220,38,38,0.3)] transition-all duration-200 hover:scale-105 hover:bg-red-700"
          onClick={toggleChat}
          aria-label="Toggle Chat"
        >
          💬
        </button>
        
        {chatOpen && (
          <div className="absolute bottom-[calc(100%+0.5rem)] right-0 w-[calc(100vw-2rem)] sm:w-80 h-96 max-w-sm bg-zinc-900 border border-red-500/20 rounded-lg flex flex-col shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            <div className="bg-red-600 p-4 flex justify-between items-center">
              <span className="font-semibold">Support Chat</span>
              <button 
                onClick={toggleChat} 
                className="bg-none border-none text-white text-xl cursor-pointer"
                aria-label="Close Chat"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto">
              {chatMessages.map((message) => (
                <div key={message.id} className={`mb-4 p-3 rounded-lg max-w-[80%] ${message.sender === 'user' ? 'bg-red-600 ml-auto' : 'bg-gray-600'}`}>
                  {message.text}
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-red-500/20">
              <input 
                type="text" 
                className="w-full p-3 bg-black border border-red-500/20 rounded-md text-white outline-none"
                placeholder="Type a message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleChatInput}
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-zinc-900 border-t border-red-500/20 pt-12 pb-4 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 text-center md:text-left">
            <div>
              <h3 className="text-red-600 mb-4 text-lg font-semibold">Support</h3>
              <a href="#faq" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">FAQ</a>
              <a href="#contact" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Contact</a>
              <a href="#guides" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Guides</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Status</a>
            </div>
            
            <div>
              <h3 className="text-red-600 mb-4 text-lg font-semibold">Company</h3>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">About</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Careers</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Privacy</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Terms</a>
            </div>
            
            <div>
              <h3 className="text-red-600 mb-4 text-lg font-semibold">Resources</h3>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">API Docs</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Blog</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Community</a>
              <a href="#" className="text-gray-400 no-underline block mb-2 transition-colors duration-200 hover:text-red-600">Updates</a>
            </div>
          </div>
          
          <div className="text-center pt-8 border-t border-red-500/20 text-gray-400">
            <p>&copy; 2025 sakuraTV. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HelpCenter;