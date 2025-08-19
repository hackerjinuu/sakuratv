'use client';
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Search, ChevronDown, ChevronUp, MessageCircle, X, Send, Clock, Users, CheckCircle, Star, Zap, Shield, BookOpen, Phone, Mail, HelpCircle, Ticket, ExternalLink, TrendingUp } from 'lucide-react';

const HelpCenter = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [expandedFAQ, setExpandedFAQ] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { id: 1, text: '👋 Hi! How can I help you today?', sender: 'bot', timestamp: new Date() }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [onlineUsers, setOnlineUsers] = useState(1247);
  const [ticketStats, setTicketStats] = useState({ resolved: 98.5, avgResponse: '< 2h' });
  const [isScrolled, setIsScrolled] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [showRating, setShowRating] = useState(false);
  
  const chatMessagesRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  const faqs = [
    {
      id: 1,
      category: 'account',
      question: 'How do I create a SakuraTV account?',
      answer: 'Creating your SakuraTV account is simple! Click "Sign Up" on our homepage, enter your email and create a secure password. You\'ll receive a verification email within 5 minutes. Click the link to activate your account and start streaming immediately.',
      tags: ['signup', 'registration', 'email', 'verification'],
      helpful: 156,
      views: 2341
    },
    {
      id: 2,
      category: 'account',
      question: 'How do I reset my password?',
      answer: 'To reset your password, go to the login page and click "Forgot Password". Enter your registered email address and we\'ll send you a secure reset link. For security, the link expires in 24 hours.',
      tags: ['password', 'reset', 'forgot', 'security'],
      helpful: 89,
      views: 1205
    },
    {
      id: 3,
      category: 'billing',
      question: 'What payment methods are accepted?',
      answer: 'We accept all major credit cards (Visa, MasterCard, Amex), PayPal, Apple Pay, Google Pay, and bank transfers for enterprise accounts. All payments are processed securely with 256-bit SSL encryption.',
      tags: ['payment', 'credit card', 'paypal', 'billing'],
      helpful: 203,
      views: 3102
    },
    {
      id: 4,
      category: 'technical',
      question: 'Why should I use a VPN with SakuraTV?',
      answer: 'While not required, using a VPN can help protect your privacy, bypass geographical restrictions, and provide a more secure streaming experience. We recommend reputable VPN providers that don\'t log user data.',
      tags: ['vpn', 'privacy', 'security', 'geo-blocking'],
      helpful: 412,
      views: 5643
    },
    {
      id: 5,
      category: 'billing',
      question: 'How do I cancel my subscription?',
      answer: 'You can cancel anytime! Go to Account Settings > Billing and click "Cancel Subscription". Your access continues until the end of your current billing period. No cancellation fees apply.',
      tags: ['cancel', 'subscription', 'billing', 'refund'],
      helpful: 67,
      views: 892
    },
    {
      id: 6,
      category: 'technical',
      question: 'Why is SakuraTV loading slowly?',
      answer: 'Slow loading can be caused by several factors: 1) Clear your browser cache and cookies 2) Disable ad-blockers temporarily 3) Check your internet speed (we recommend 25 Mbps for 4K) 4) Try a different browser. Contact our 24/7 support if issues persist.',
      tags: ['slow', 'loading', 'performance', 'speed'],
      helpful: 134,
      views: 1876
    },
    {
      id: 7,
      category: 'technical',
      question: 'Which devices and browsers are supported?',
      answer: 'SakuraTV works on: Chrome, Firefox, Safari, Edge (latest versions), Smart TVs (Samsung, LG, Sony), iOS/Android apps, Roku, Apple TV, Chromecast, and gaming consoles (PS5, Xbox). Internet Explorer is not supported.',
      tags: ['compatibility', 'devices', 'browsers', 'streaming'],
      helpful: 289,
      views: 4127
    },
    {
      id: 8,
      category: 'streaming',
      question: 'What video quality options are available?',
      answer: 'SakuraTV offers multiple quality options: 480p, 720p HD, 1080p Full HD, and 4K Ultra HD. Quality automatically adjusts based on your internet speed, but you can manually select your preferred quality in video settings.',
      tags: ['quality', '4k', 'hd', 'streaming'],
      helpful: 178,
      views: 2654
    },
    {
      id: 9,
      category: 'streaming',
      question: 'Can I download content for offline viewing?',
      answer: 'Yes! Premium subscribers can download select content for offline viewing on mobile apps. Downloaded content expires after 30 days or 48 hours after first play. Up to 100 downloads allowed simultaneously.',
      tags: ['download', 'offline', 'mobile', 'premium'],
      helpful: 245,
      views: 3789
    },
    {
      id: 10,
      category: 'account',
      question: 'How many devices can I use simultaneously?',
      answer: 'Basic plan: 1 device, Standard plan: 2 devices, Premium plan: 4 devices, Family plan: 6 devices. You can manage your devices in Account Settings and remove old devices anytime.',
      tags: ['devices', 'simultaneous', 'streaming', 'plans'],
      helpful: 167,
      views: 2456
    }
  ];

  const quickActions = [
    {
      icon: HelpCircle,
      title: 'Browse FAQ',
      description: 'Find instant answers to common questions',
      action: 'faq',
      color: 'from-red-900 to-red-800'
    },
    {
      icon: Ticket,
      title: 'Submit Ticket',
      description: 'Get personalized technical support',
      action: 'ticket',
      color: 'from-red-800 to-red-700'
    },
    {
      icon: MessageCircle,
      title: 'Live Chat',
      description: '24/7 instant assistance available',
      action: 'chat',
      color: 'from-red-700 to-red-600'
    },
    {
      icon: BookOpen,
      title: 'User Guides',
      description: 'Comprehensive setup tutorials',
      action: 'guides',
      color: 'from-red-600 to-red-500'
    }
  ];

  const contactMethods = [
    {
      icon: Mail,
      title: 'Email Support',
      description: 'Detailed assistance within 2 hours',
      action: 'mailto:support@sakuratv.com',
      status: 'Response < 2h',
      availability: '24/7'
    },
    {
      icon: Phone,
      title: 'Phone Support',
      description: 'Speak directly with our experts',
      action: 'tel:+1-800-SAKURA',
      status: 'Available now',
      availability: 'Mon-Fri 9AM-9PM EST'
    },
    {
      icon: MessageCircle,
      title: 'Live Chat',
      description: 'Instant help from our team',
      action: 'chat',
      status: `${onlineUsers} agents online`,
      availability: '24/7'
    }
  ];

  const botResponses = [
    "Thanks for reaching out! I'm analyzing your question and will connect you with the right specialist.",
    "I've found some relevant articles that might help. Let me also get a human agent for you.",
    "Great question! I'm searching our knowledge base for the most up-to-date information.",
    "I understand your concern. Let me escalate this to our technical team for personalized assistance.",
    "I've logged your issue with reference #SK" + Math.random().toString(36).substr(2, 6).toUpperCase() + ". A specialist will respond shortly."
  ];

  // Enhanced search functionality
  const performSearch = (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const results = faqs.filter(faq => {
      const searchTerms = query.toLowerCase().split(' ');
      const searchableText = `${faq.question} ${faq.answer} ${faq.tags.join(' ')}`.toLowerCase();
      return searchTerms.some(term => searchableText.includes(term));
    });

    setSearchResults(results.slice(0, 5));
    setShowSearchResults(true);
  };

  const filteredFAQs = faqs.filter(faq => {
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const toggleFAQ = (id) => {
    setExpandedFAQ(expandedFAQ === id ? null : id);
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  const handleQuickAction = (action) => {
    switch(action) {
      case 'faq':
        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
        break;
      case 'chat':
        setChatOpen(true);
        break;
      case 'ticket':
        window.open('/support/ticket', '_blank');
        break;
      case 'guides':
        window.open('/guides', '_blank');
        break;
    }
  };

  const handleChatSubmit = () => {
    const message = chatInput.trim();
    if (!message) return;

    const newMessage = {
      id: chatMessages.length + 1,
      text: message,
      sender: 'user',
      timestamp: new Date()
    };
    
    setChatMessages(prev => [...prev, newMessage]);
    setChatInput('');
    setIsTyping(true);
    
    // Simulate bot response
    setTimeout(() => {
      setIsTyping(false);
      const randomResponse = botResponses[Math.floor(Math.random() * botResponses.length)];
      const botResponse = {
        id: chatMessages.length + 2,
        text: randomResponse,
        sender: 'bot',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, botResponse]);
      
      // Show rating after bot response
      if (chatMessages.length > 4 && !showRating) {
        setTimeout(() => setShowRating(true), 2000);
      }
    }, 1500 + Math.random() * 1000);
  };

  const handleRating = (rating) => {
    setUserRating(rating);
    setTimeout(() => setShowRating(false), 2000);
  };

  // Auto-scroll chat messages
  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Update time and stats
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      setOnlineUsers(prev => prev + Math.floor(Math.random() * 3) - 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Handle scroll effects
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="font-sans bg-black text-white leading-relaxed min-h-screen">
      {/* Enhanced Header */}
      <header className={`bg-black/95 backdrop-blur-md border-b transition-all duration-300 py-4 sticky top-0 z-[100] ${isScrolled ? 'border-red-600/30 shadow-lg shadow-red-600/10' : 'border-red-600/20'}`}>
        <nav className="max-w-7xl mx-auto px-4 sm:px-8 flex justify-between items-center">
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-red-600 via-red-500 to-red-400 bg-clip-text text-transparent">
              SakuraTV
            </div>
            <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
          </Link>
          
          {/* Desktop Navigation */}
          <ul className="hidden md:flex gap-8 list-none items-center">
            <li><Link href="/" className="text-white no-underline transition-all duration-200 hover:text-red-400 hover:scale-105">Home</Link></li>
            <li><a href="#faq" className="text-white no-underline transition-all duration-200 hover:text-red-400 hover:scale-105">FAQ</a></li>
            <li><a href="#contact" className="text-white no-underline transition-all duration-200 hover:text-red-400 hover:scale-105">Contact</a></li>
            <li><a href="#guides" className="text-white no-underline transition-all duration-200 hover:text-red-400 hover:scale-105">Guides</a></li>
            <li>
              <div className="flex items-center space-x-2 px-3 py-1 bg-red-600/20 border border-red-600/30 rounded-full">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-xs text-gray-300">{onlineUsers} agents online</span>
              </div>
            </li>
            {/* Real-time clock display */}
            <li className="text-sm text-gray-400">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</li>
          </ul>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-white z-[110] p-2" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X size={24} /> : (
              <div className="space-y-1">
                <div className="w-6 h-0.5 bg-white"></div>
                <div className="w-6 h-0.5 bg-white"></div>
                <div className="w-6 h-0.5 bg-white"></div>
              </div>
            )}
          </button>
        </nav>
        
        {/* Mobile Navigation Menu */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 w-full bg-black/95 backdrop-blur-md border-b border-red-600/20 z-[99]">
            <ul className="flex flex-col items-center gap-6 list-none p-8">
              <li><Link href="/" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-400" onClick={() => setIsMenuOpen(false)}>Home</Link></li>
              <li><a href="#faq" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-400" onClick={() => setIsMenuOpen(false)}>FAQ</a></li>
              <li><a href="#contact" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-400" onClick={() => setIsMenuOpen(false)}>Contact</a></li>
              <li><a href="#guides" className="text-white text-lg no-underline transition-colors duration-200 hover:text-red-400" onClick={() => setIsMenuOpen(false)}>Guides</a></li>
            </ul>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Hero Section */}
        <section className="text-center py-16 md:py-24">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="bg-gradient-to-r from-red-600 via-red-500 to-red-400 bg-clip-text text-transparent">
                How can we help?
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 mb-12">
              Get instant answers, expert support, and step-by-step guides
            </p>
            
            {/* Enhanced Search */}
            <div className="relative max-w-3xl mx-auto">
              <div className="relative">
                <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 text-gray-400" size={24} />
                <input 
                  type="text" 
                  className="w-full py-6 pl-16 pr-6 bg-zinc-900/50 border-2 border-red-600/30 rounded-2xl text-white text-lg outline-none transition-all duration-300 focus:border-red-600 focus:shadow-lg focus:shadow-red-600/20 backdrop-blur-sm"
                  placeholder="Search for answers, guides, or ask a question..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={() => setShowSearchResults(true)}
                />
              </div>
              
              {/* Search Results Dropdown */}
              {showSearchResults && searchResults.length > 0 && (
                <div className="absolute top-full mt-2 w-full bg-zinc-900/95 backdrop-blur-md border border-red-600/30 rounded-xl shadow-xl z-50">
                  {searchResults.map((result) => (
                    <div 
                      key={result.id} 
                      className="p-4 hover:bg-red-600/10 cursor-pointer transition-colors border-b border-gray-700 last:border-b-0"
                      onClick={() => {
                        setExpandedFAQ(result.id);
                        setShowSearchResults(false);
                        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="text-white font-medium mb-1">{result.question}</h4>
                          <p className="text-gray-400 text-sm line-clamp-2">{result.answer.substring(0, 100)}...</p>
                        </div>
                        <div className="text-xs text-gray-500 ml-4">
                          <div className="flex items-center space-x-2">
                            <span>{result.views} views</span>
                            <span>•</span>
                            <span>👍 {result.helpful}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 max-w-4xl mx-auto">
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-red-600/20 rounded-xl p-4">
                <div className="flex items-center justify-center space-x-2">
                  <CheckCircle className="text-green-400" size={20} />
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{ticketStats.resolved}%</div>
                    <div className="text-xs text-gray-400">Resolved</div>
                  </div>
                </div>
              </div>
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-red-600/20 rounded-xl p-4">
                <div className="flex items-center justify-center space-x-2">
                  <Clock className="text-blue-400" size={20} />
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{ticketStats.avgResponse}</div>
                    <div className="text-xs text-gray-400">Avg Response</div>
                  </div>
                </div>
              </div>
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-red-600/20 rounded-xl p-4">
                <div className="flex items-center justify-center space-x-2">
                  <Users className="text-purple-400" size={20} />
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{onlineUsers}</div>
                    <div className="text-xs text-gray-400">Agents Online</div>
                  </div>
                </div>
              </div>
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-red-600/20 rounded-xl p-4">
                <div className="flex items-center justify-center space-x-2">
                  <Star className="text-yellow-400" size={20} />
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">4.9</div>
                    <div className="text-xs text-gray-400">Rating</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="my-20">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
            <span className="bg-gradient-to-r from-red-600 to-red-400 bg-clip-text text-transparent">
              Quick Solutions
            </span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickActions.map((action, index) => (
              <div 
                key={index}
                className="group relative overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-800 border border-red-600/20 rounded-2xl p-8 cursor-pointer transition-all duration-300 hover:scale-105 hover:border-red-600/50 hover:shadow-2xl hover:shadow-red-600/20"
                onClick={() => handleQuickAction(action.action)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-center w-16 h-16 bg-red-600/20 rounded-2xl mb-6 group-hover:bg-red-600/30 transition-colors">
                    <action.icon className="text-red-400" size={32} />
                  </div>
                  <h3 className="text-xl font-semibold mb-3 text-white group-hover:text-red-300 transition-colors">{action.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed group-hover:text-gray-300 transition-colors">{action.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="my-20" id="faq">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
            <span className="bg-gradient-to-r from-red-600 to-red-400 bg-clip-text text-transparent">
              Frequently Asked Questions
            </span>
          </h2>
          
          {/* Category Filters */}
          <div className="flex gap-3 mb-12 flex-wrap justify-center">
            {['all', 'account', 'billing', 'technical', 'streaming'].map((category) => (
              <button 
                key={category}
                className={`px-6 py-3 border-2 rounded-full font-medium cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                  activeCategory === category 
                    ? 'bg-gradient-to-r from-red-600 to-red-500 border-red-600 text-white shadow-lg shadow-red-600/30' 
                    : 'bg-transparent border-red-600/30 text-gray-300 hover:bg-red-600/10 hover:border-red-600/50 hover:text-white'
                }`}
                onClick={() => setActiveCategory(category)}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </button>
            ))}
          </div>
          
          {/* FAQ Items */}
          <div className="grid gap-4 max-w-4xl mx-auto">
            {filteredFAQs.map((faq) => (
              <div key={faq.id} className="bg-gradient-to-r from-zinc-900/50 to-zinc-800/50 border border-red-600/20 rounded-2xl overflow-hidden backdrop-blur-sm hover:border-red-600/40 transition-all duration-300">
                <div 
                  className="p-6 cursor-pointer flex justify-between items-center transition-all duration-200 hover:bg-red-600/5 group"
                  onClick={() => toggleFAQ(faq.id)}
                >
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-red-300 transition-colors">{faq.question}</h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-400">
                      <span className="flex items-center space-x-1">
                        <TrendingUp size={14} />
                        <span>{faq.views} views</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <CheckCircle size={14} />
                        <span>{faq.helpful} found helpful</span>
                      </span>
                      <div className="flex space-x-1">
                        {faq.tags.slice(0, 2).map((tag) => (
                          <span key={tag} className="bg-red-600/20 text-red-300 px-2 py-1 rounded-full text-xs">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="ml-4">
                    {expandedFAQ === faq.id ? (
                      <ChevronUp className="text-red-400 transition-transform duration-200" size={24} />
                    ) : (
                      <ChevronDown className="text-red-400 transition-transform duration-200" size={24} />
                    )}
                  </div>
                </div>
                <div className={`overflow-hidden transition-all duration-300 ${expandedFAQ === faq.id ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <div className="px-6 pb-6">
                    <div className="bg-black/30 rounded-xl p-4 border-l-4 border-red-600">
                      <p className="text-gray-300 leading-relaxed">{faq.answer}</p>
                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-700">
                        <div className="text-sm text-gray-400">
                          Was this helpful?
                        </div>
                        <div className="flex space-x-2">
                          <button className="px-3 py-1 bg-green-600/20 text-green-400 rounded-full text-sm hover:bg-green-600/30 transition-colors">
                            👍 Yes
                          </button>
                          <button className="px-3 py-1 bg-red-600/20 text-red-400 rounded-full text-sm hover:bg-red-600/30 transition-colors">
                            👎 No
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredFAQs.length === 0 && (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl text-gray-400 mb-2">No results found</h3>
              <p className="text-gray-500">Try adjusting your search or browse different categories</p>
            </div>
          )}
        </section>

        {/* Contact Section */}
        <section className="my-20" id="contact">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
            <span className="bg-gradient-to-r from-red-600 to-red-400 bg-clip-text text-transparent">
              Contact Our Support Team
            </span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {contactMethods.map((method, index) => (
              <div 
                key={index}
                className="group bg-gradient-to-br from-zinc-900 to-zinc-800 border border-red-600/20 rounded-2xl p-8 text-center transition-all duration-300 hover:scale-105 hover:border-red-600/50 hover:shadow-2xl hover:shadow-red-600/20 cursor-pointer"
                onClick={() => method.action === 'chat' ? setChatOpen(true) : window.open(method.action, '_blank')}
              >
                <div className="flex items-center justify-center w-20 h-20 bg-red-600/20 rounded-full mb-6 mx-auto group-hover:bg-red-600/30 transition-colors">
                  <method.icon className="text-red-400 group-hover:text-red-300" size={40} />
                </div>
                <h3 className="text-xl font-semibold mb-3 text-white group-hover:text-red-300 transition-colors">{method.title}</h3>
                <p className="text-gray-400 mb-4 group-hover:text-gray-300 transition-colors">{method.description}</p>
                
                <div className="space-y-2 mb-6">
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-sm text-green-400">{method.status}</span>
                  </div>
                  <div className="text-xs text-gray-500">{method.availability}</div>
                </div>
                
                <button className="w-full bg-gradient-to-r from-red-600 to-red-500 text-white border-none py-3 px-6 rounded-xl font-medium transition-all duration-200 hover:from-red-500 hover:to-red-400 hover:shadow-lg transform hover:scale-105">
                  {method.action === 'chat' ? 'Start Chat' : method.title.includes('Email') ? 'Send Email' : 'Call Now'}
                </button>
              </div>
            ))}
          </div>

          {/* Additional Support Resources */}
          <div className="mt-16 bg-gradient-to-r from-red-600/10 to-red-400/10 border border-red-600/30 rounded-2xl p-8">
            <div className="text-center mb-8">
              <h3 className="text-2xl font-bold text-white mb-4">Need More Help?</h3>
              <p className="text-gray-400">Explore our comprehensive support resources</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <a href="/status" className="flex items-center space-x-3 p-4 bg-black/30 rounded-xl hover:bg-black/50 transition-colors group">
                <Zap className="text-yellow-400 group-hover:text-yellow-300" size={24} />
                <div>
                  <div className="text-white font-medium">System Status</div>
                  <div className="text-xs text-gray-400">Check service uptime</div>
                </div>
                <ExternalLink className="text-gray-400 ml-auto" size={16} />
              </a>
              
              <a href="/community" className="flex items-center space-x-3 p-4 bg-black/30 rounded-xl hover:bg-black/50 transition-colors group">
                <Users className="text-blue-400 group-hover:text-blue-300" size={24} />
                <div>
                  <div className="text-white font-medium">Community</div>
                  <div className="text-xs text-gray-400">Join discussions</div>
                </div>
                <ExternalLink className="text-gray-400 ml-auto" size={16} />
              </a>
              
              <a href="/api-docs" className="flex items-center space-x-3 p-4 bg-black/30 rounded-xl hover:bg-black/50 transition-colors group">
                <BookOpen className="text-green-400 group-hover:text-green-300" size={24} />
                <div>
                  <div className="text-white font-medium">API Docs</div>
                  <div className="text-xs text-gray-400">Developer resources</div>
                </div>
                <ExternalLink className="text-gray-400 ml-auto" size={16} />
              </a>
              
              <a href="/security" className="flex items-center space-x-3 p-4 bg-black/30 rounded-xl hover:bg-black/50 transition-colors group">
                <Shield className="text-purple-400 group-hover:text-purple-300" size={24} />
                <div>
                  <div className="text-white font-medium">Security</div>
                  <div className="text-xs text-gray-400">Privacy & safety</div>
                </div>
                <ExternalLink className="text-gray-400 ml-auto" size={16} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Enhanced Chat Widget */}
      <div className="fixed bottom-6 right-6 z-[1000]">
        {!chatOpen && (
          <div className="absolute bottom-20 right-0 bg-gradient-to-r from-red-600 to-red-500 text-white px-4 py-2 rounded-lg shadow-lg animate-bounce">
            <div className="text-sm font-medium">Need help? Chat with us! 💬</div>
            <div className="absolute bottom-0 right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-red-500"></div>
          </div>
        )}
        
        <button 
          className="w-16 h-16 rounded-full bg-gradient-to-r from-red-600 to-red-500 border-2 border-red-400/50 text-white flex items-center justify-center cursor-pointer shadow-2xl shadow-red-600/30 transition-all duration-300 hover:scale-110 hover:shadow-red-600/50 group relative overflow-hidden"
          onClick={() => setChatOpen(!chatOpen)}
          aria-label="Toggle Chat"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <MessageCircle className="relative z-10" size={28} />
          <div className="absolute top-2 right-2 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
        </button>
        
        {chatOpen && (
          <div className="absolute bottom-20 right-0 w-96 h-[500px] max-w-[calc(100vw-3rem)] bg-gradient-to-br from-zinc-900 to-black border-2 border-red-600/30 rounded-2xl flex flex-col shadow-2xl shadow-black/50 backdrop-blur-md">
            {/* Chat Header */}
            <div className="bg-gradient-to-r from-red-600 to-red-500 p-4 flex justify-between items-center rounded-t-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <MessageCircle size={18} />
                </div>
                <div>
                  <div className="font-semibold text-white">SakuraTV Support</div>
                  <div className="text-xs text-red-100 flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span>Online • {onlineUsers} agents available</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setChatOpen(false)} 
                className="bg-none border-none text-white text-xl cursor-pointer hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
                aria-label="Close Chat"
              >
                <X size={18} />
              </button>
            </div>
            
            {/* Chat Messages */}
            <div ref={chatMessagesRef} className="flex-1 p-4 overflow-y-auto space-y-4 bg-black/20">
              {chatMessages.map((message) => (
                <div key={message.id} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl relative ${
                    message.sender === 'user' 
                      ? 'bg-gradient-to-r from-red-600 to-red-500 text-white ml-4' 
                      : 'bg-zinc-800 text-gray-100 mr-4 border border-red-600/20'
                  }`}>
                    <div className="text-sm">{message.text}</div>
                    <div className={`text-xs mt-1 opacity-70 ${message.sender === 'user' ? 'text-red-100' : 'text-gray-400'}`}>
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-zinc-800 border border-red-600/20 p-3 rounded-2xl mr-4 max-w-[80%]">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-red-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-red-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Rating System */}
            {showRating && (
              <div className="px-4 py-2 border-t border-red-600/20 bg-zinc-900/50">
                <div className="text-center">
                  <div className="text-sm text-gray-400 mb-2">Rate your experience:</div>
                  <div className="flex justify-center space-x-1">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        onClick={() => handleRating(rating)}
                        className={`text-lg transition-colors ${
                          userRating >= rating ? 'text-yellow-400' : 'text-gray-600 hover:text-yellow-400'
                        }`}
                      >
                        ⭐
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {/* Chat Input */}
            <div className="p-4 border-t border-red-600/20 bg-zinc-900/30">
              <div className="flex space-x-2">
                <input 
                  type="text" 
                  className="flex-1 p-3 bg-black/50 border border-red-600/30 rounded-xl text-white outline-none focus:border-red-600 transition-colors placeholder-gray-500"
                  placeholder="Type your message..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleChatSubmit()}
                />
                <button 
                  onClick={handleChatSubmit}
                  className="bg-gradient-to-r from-red-600 to-red-500 text-white border-none p-3 rounded-xl cursor-pointer transition-all duration-200 hover:from-red-500 hover:to-red-400 hover:scale-105 disabled:opacity-50"
                  disabled={!chatInput.trim()}
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-gradient-to-b from-zinc-900 to-black border-t border-red-600/20 pt-16 pb-8 mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            {/* Brand Section */}
            <div className="md:col-span-1">
              <div className="flex items-center space-x-2 mb-6">
                <div className="text-2xl font-bold bg-gradient-to-r from-red-600 to-red-400 bg-clip-text text-transparent">
                  SakuraTV
                </div>
                <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                Premium streaming experience with 24/7 support and cutting-edge technology.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="w-10 h-10 bg-red-600/20 rounded-full flex items-center justify-center text-red-400 hover:bg-red-600/30 transition-colors">
                  📱
                </a>
                <a href="#" className="w-10 h-10 bg-red-600/20 rounded-full flex items-center justify-center text-red-400 hover:bg-red-600/30 transition-colors">
                  🐦
                </a>
                <a href="#" className="w-10 h-10 bg-red-600/20 rounded-full flex items-center justify-center text-red-400 hover:bg-red-600/30 transition-colors">
                  💼
                </a>
              </div>
            </div>
            
            {/* Support Links */}
            <div>
              <h3 className="text-red-400 mb-6 text-lg font-semibold">Support</h3>
              <div className="space-y-3">
                <a href="#faq" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Help Center</a>
                <a href="#contact" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Contact Support</a>
                <a href="/guides" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">User Guides</a>
                <a href="/status" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">System Status</a>
                <a href="/community" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Community Forum</a>
              </div>
            </div>
            
            {/* Company Links */}
            <div>
              <h3 className="text-red-400 mb-6 text-lg font-semibold">Company</h3>
              <div className="space-y-3">
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">About Us</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Careers</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Press Kit</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Privacy Policy</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Terms of Service</a>
              </div>
            </div>
            
            {/* Resources Links */}
            <div>
              <h3 className="text-red-400 mb-6 text-lg font-semibold">Resources</h3>
              <div className="space-y-3">
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">API Documentation</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Blog</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Downloads</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Security</a>
                <a href="/coming" className="text-gray-400 no-underline block transition-colors duration-200 hover:text-red-400">Release Notes</a>
              </div>
            </div>
          </div>
          
          {/* Footer Bottom */}
          <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-red-600/20">
            <div className="text-gray-400 text-sm mb-4 md:mb-0">
              &copy; 2025 SakuraTV. All rights reserved. Built with ❤️ for streamers worldwide.
            </div>
            <div className="flex items-center space-x-6 text-sm text-gray-400">
              <span className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span>All systems operational</span>
              </span>
              <span>Last updated: {currentTime.toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Click outside to close search results */}
      {showSearchResults && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setShowSearchResults(false)}
        ></div>
      )}
    </div>
  );
};

export default HelpCenter;
