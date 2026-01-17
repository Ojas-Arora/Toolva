import { lazy, Suspense } from 'react';
import { useState, useEffect } from 'react';
import { Menu, Search, Filter, Zap, BookOpen, Users, Brain, Workflow, Book, Trophy, GraduationCap } from 'lucide-react';
import { categories } from './data/categories';
import Sidebar from './components/Sidebar';
import ThemeToggle from './components/ThemeToggle';
import AuthModal from './components/AuthModal';
import UserMenu from './components/UserMenu';
import LoadingSpinner from './components/LoadingSpinner';
import toast, { Toaster } from 'react-hot-toast';
import Pagination from './components/Pagination';
import { supabase } from './lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Profile from './pages/Profile';
import Favorites from './pages/Favorites';
import Settings from './pages/Settings';
import ReactGA from 'react-ga4';
import { GitHubSignIn } from './components/GitHubSignIn';
import { AuthCallback } from './pages/AuthCallback';
import { AITool } from './types';

// Lazy load components
const ToolCard = lazy(() => import('./components/ToolCard'));
const ToolFinder = lazy(() => import('./components/ToolFinder'));
const CompareTools = lazy(() => import('./components/CompareTools'));
const PersonaRecommendations = lazy(() => import('./components/PersonaRecommendations'));
const PromptExplorer = lazy(() => import('./components/PromptExplorer'));
const WorkflowBuilder = lazy(() => import('./components/WorkflowBuilder'));
const AILearningHub = lazy(() => import('./components/AILearningHub'));
const AITermsDictionary = lazy(() => import('./components/AITermsDictionary'));
const WeeklyRecommendations = lazy(() => import('./components/WeeklyRecommendations'));
const SubmitTool = lazy(() => import('./components/SubmitTool'));
const Footer = lazy(() => import('./components/Footer'));

function App() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });
  const [showSidebar, setShowSidebar] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [view, setView] = useState<'grid' | 'finder' | 'compare' | 'submit' | 'personas' | 'prompts' | 'workflows' | 'learning' | 'dictionary' | 'weekly'>('grid');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [user, setUser] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [tools, setTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const itemsPerPage = 12;

  useEffect(() => {
    fetchTools();
  }, []);

  const fetchTools = async () => {
    try {
      const { data, error } = await supabase
        .from('tools')
        .select('*')
        .eq('verified', true);

      if (error) throw error;
      setTools(data);
    } catch (error) {
      console.error('Error fetching tools:', error);
      // Fallback to mock data if Supabase fails
      const mockTools: AITool[] = [
        {
          id: '1',
          name: 'ChatGPT',
          description: 'Advanced conversational AI assistant',
          category: 'Chatbots',
          url: 'https://chat.openai.com',
          image: '',
          pricing: 'Freemium',
          rating: 4.8,
          dailyUsers: '10M+',
          modelType: 'GPT-4',
          easeOfUse: 5,
          userExperience: 5,
          featured: true
        },
        {
          id: '2',
          name: 'Midjourney',
          description: 'AI-powered image generation tool',
          category: 'Image Generation',
          url: 'https://midjourney.com',
          image: '',
          pricing: 'Paid',
          rating: 4.6,
          dailyUsers: '2M+',
          modelType: 'Diffusion',
          easeOfUse: 4,
          userExperience: 4,
          featured: true
        }
      ];
      setTools(mockTools);
      toast.success('Showing demo data - configure Supabase for full functionality');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const script1 = document.createElement('script');
    script1.src = "https://www.googletagmanager.com/gtag/js?id=G-N87HLGF2NN";
    script1.async = true;
    document.head.appendChild(script1);

    const script2 = document.createElement('script');
    script2.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-N87HLGF2NN');
    `;
    document.head.appendChild(script2);
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Session error:', error);
          await supabase.auth.signOut();
          setUser(null);
          setFavorites([]);
          return;
        }

        setUser(session?.user ?? null);
        if (session?.user) {
          fetchFavorites(session.user.id);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        await supabase.auth.signOut();
        setUser(null);
        setFavorites([]);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchFavorites(session.user.id);
        } else {
          setFavorites([]);
        }
      } else if (event === 'SIGNED_IN') {
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchFavorites(session.user.id);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchFavorites = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('favorites')
        .select('tool_id')
        .eq('user_id', userId);

      if (error) throw error;
      setFavorites(data.map(f => f.tool_id));
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const handleToggleTheme = () => {
    setIsDark(!isDark);
  };

  const handleFavorite = async (toolId: string) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    try {
      if (favorites.includes(toolId)) {
        // Remove from favorites
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('tool_id', toolId);

        if (error) throw error;
        setFavorites(favorites.filter(id => id !== toolId));
        toast.success('Removed from favorites');
      } else {
        // Check if favorite already exists before inserting
        const { data: existingFavorite, error: checkError } = await supabase
          .from('favorites')
          .select('id')
          .eq('user_id', user.id)
          .eq('tool_id', toolId)
          .single();

        if (checkError && checkError.code !== 'PGRST116') {
          // PGRST116 is "not found" error, which is expected when no record exists
          throw checkError;
        }

        if (existingFavorite) {
          // Already exists, just update local state
          if (!favorites.includes(toolId)) {
            setFavorites([...favorites, toolId]);
          }
          toast.success('Already in favorites');
          return;
        }

        // Insert new favorite
        const { error } = await supabase
          .from('favorites')
          .insert([{ user_id: user.id, tool_id: toolId }]);

        if (error) throw error;
        setFavorites([...favorites, toolId]);
        toast.success('Added to favorites');
      }
    } catch (error) {
      console.error('Error managing favorites:', error);
      toast.error('Failed to update favorites');
      // Re-fetch to ensure state synchronization
      await fetchFavorites(user.id);
    }
  };

  // Handle category selection from hero section
  const handleCategorySelect = (categoryName: string) => {
    setSelectedCategory(categoryName);
    // Scroll to tools section
    const toolsSection = document.getElementById('tools-section');
    if (toolsSection) {
      toolsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const filteredTools = tools.filter(tool => 
    (selectedCategory === 'All' || tool.category === selectedCategory) &&
    (searchQuery === '' || 
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalPages = Math.ceil(filteredTools.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTools = filteredTools.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery]);

  const navItems = [
    { label: 'Griha', icon: BookOpen, view: 'grid' },
    { label: 'Veda', icon: Search, view: 'finder' },
    { label: 'Tulna', icon: Filter, view: 'compare' },
    { label: 'Vyakta', icon: Users, view: 'personas' },
    { label: 'Uttara', icon: Brain, view: 'prompts' },
    { label: 'Disha', icon: Workflow, view: 'workflows' },
    { label: 'Vidya', icon: GraduationCap, view: 'learning' },
    { label: 'Medha', icon: Book, view: 'dictionary' },
    { label: 'Saptak', icon: Trophy, view: 'weekly' },
    { label: 'Samarp', icon: Zap, view: 'submit' }
  ];

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
        <Toaster position="top-right" />
        
        <AnimatePresence>
          {showSidebar && (
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 shadow-lg"
            >
              <Sidebar
                categories={categories}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                onClose={() => setShowSidebar(false)}
                onFilterChange={() => {}}
                toolsCount={tools.length}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 flex flex-col">
          <header className="fixed top-0 left-0 right-0 z-30 bg-white dark:bg-gray-800 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center">
                  <button
                    onClick={() => setShowSidebar(!showSidebar)}
                    className="p-2 rounded-md text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
                  >
                    <Menu className="h-6 w-6" />
                  </button>
                  <Link to="/" className="flex items-center">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white ml-2">
                      Toolva
                    </h1>
                  </Link>
                </div>

                <nav className="hidden lg:flex space-x-2">
                  {navItems.map(item => (
                    <button
                      key={item.label}
                      onClick={() => setView(item.view as any)}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        view === item.view
                          ? 'bg-blue-600 text-white shadow-lg'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <item.icon className="h-5 w-5 inline-block mr-1" />
                      {item.label}
                    </button>
                  ))}
                </nav>

                <div className="flex items-center space-x-4">
                  <ThemeToggle isDark={isDark} onToggle={handleToggleTheme} />
                  {user ? (
                    <UserMenu user={user} />
                  ) : (
                    <button
                      onClick={() => setShowAuthModal(true)}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                    >
                      Sign In
                    </button>
                  )}
                </div>
              </div>
            </div>
          </header>

          <Routes>
            <Route path="/profile" element={<Profile />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/" element={
              <main className="flex-1 pt-16 pb-20">
                {view === 'grid' && (
                  <div className="bg-gray-900 min-h-[500px] relative">
                    <div className="absolute inset-0 overflow-hidden">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_#1a237e,_transparent_50%)]" />
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_#0d47a1,_transparent_50%)]" />
                      <div className="absolute inset-0 bg-grid-pattern opacity-10" />
                    </div>

                    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.8 }}
                        className="text-center max-w-4xl mx-auto"
                      >
                        <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold mb-8 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                          Discover the Best AI Tools
                        </h1>
                        <p className="text-lg sm:text-xl md:text-2xl text-gray-300 mb-12">
                          Browse our directory of {tools.length}+ AI tools to find the right solution for your needs
                        </p>

                        <div className="relative max-w-2xl mx-auto mb-12">
                          <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20" />
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <input
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search AI tools by name, description, or category..."
                              className="w-full pl-12 pr-4 py-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>

                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.4, duration: 0.8 }}
                          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-12 px-4"
                        >
                          {categories.slice(0, 8).map((category) => {
                            const Icon = category.icon;
                            return (
                              <motion.button
                                key={category.name}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleCategorySelect(category.name)}
                                className={`flex flex-col items-center justify-center p-4 sm:p-6 rounded-xl backdrop-blur-sm border border-white/20 transition-all ${
                                  selectedCategory === category.name
                                    ? 'bg-blue-600/30 border-blue-400'
                                    : 'bg-white/5 hover:bg-white/10'
                                }`}
                              >
                                <Icon className="mb-2 text-xl sm:text-2xl text-blue-400" />
                                <span className="mt-1 text-xs sm:text-sm font-semibold text-white">{category.name}</span>
                              </motion.button>
                            );
                          })}
                        </motion.div>
                      </motion.div>
                    </div>
                  </div>
                )}

                <div id="tools-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                  {view === 'grid' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.5 }}
                    >
                      {/* Features Section */}
                      <section className="mb-20">
                        <div className="text-center mb-16">
                          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">Powerful Features</h2>
                          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                            Everything you need to discover, compare, and master AI tools
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                          {[
                            { icon: Search, title: 'Smart Finder', desc: 'Find the perfect AI tool with our intelligent search and filtering system' },
                            { icon: Filter, title: 'Easy Comparison', desc: 'Compare multiple tools side-by-side with detailed feature breakdowns' },
                            { icon: Users, title: 'Community Reviews', desc: 'Read authentic user reviews and ratings from real AI practitioners' },
                            { icon: Zap, title: 'Quick Favorites', desc: 'Save and organize your favorite tools for easy access later' }
                          ].map((feature, index) => {
                            const Icon = feature.icon;
                            return (
                              <motion.div
                                key={feature.title}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1, duration: 0.5 }}
                                className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-shadow text-center"
                              >
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
                                  <Icon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                                </div>
                                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">{feature.title}</h3>
                                <p className="text-gray-600 dark:text-gray-400">{feature.desc}</p>
                              </motion.div>
                            );
                          })}
                        </div>
                      </section>

                      {/* What is Toolva Section */}
                      <section className="mb-20 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-8 md:p-12">
                        <div className="max-w-4xl mx-auto">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                            <motion.div
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5 }}
                            >
                              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6">What is Toolva?</h2>
                              <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                                Toolva is the ultimate AI tools directory designed for developers, designers, and AI enthusiasts. 
                                We help you discover, compare, and master the best AI tools available today.
                              </p>
                              <ul className="space-y-3">
                                {[
                                  'Comprehensive database of 1000+ AI tools',
                                  'Detailed comparisons and unbiased reviews',
                                  'Community-driven recommendations',
                                  'Regular updates on emerging AI technologies'
                                ].map((item, index) => (
                                  <li key={index} className="flex items-start">
                                    <div className="flex-shrink-0 mt-1">
                                      <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                      </div>
                                    </div>
                                    <span className="ml-3 text-gray-700 dark:text-gray-300">{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </motion.div>
                            <motion.div
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5, delay: 0.2 }}
                              className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
                            >
                              <div className="text-center">
                                <div className="text-5xl font-bold text-blue-600 dark:text-blue-400 mb-2">{tools.length}+</div>
                                <div className="text-gray-600 dark:text-gray-400">AI Tools Catalogued</div>
                              </div>
                              <div className="mt-6 space-y-4">
                                <div className="flex justify-between">
                                  <span className="text-gray-600 dark:text-gray-400">Categories</span>
                                  <span className="font-semibold text-gray-900 dark:text-white">{categories.length - 1}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600 dark:text-gray-400">Verified Tools</span>
                                  <span className="font-semibold text-gray-900 dark:text-white">
                                    {tools.filter(t => t.featured).length}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600 dark:text-gray-400">Avg. Rating</span>
                                  <span className="font-semibold text-gray-900 dark:text-white">
                                    {(tools.reduce((acc, tool) => acc + tool.rating, 0) / tools.length).toFixed(1)}
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          </div>
                        </div>
                      </section>

                      {/* Top-Rated Tools Section */}
                      <section className="mb-20">
                        <div className="flex items-center justify-between mb-12">
                          <div>
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Top-Rated AI Tools</h2>
                            <p className="text-gray-600 dark:text-gray-400 mt-2">Highest rated tools by our community</p>
                          </div>
                          <button 
                            onClick={() => setSelectedCategory('All')}
                            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                          >
                            View All Tools →
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                          {tools
                            .sort((a, b) => b.rating - a.rating)
                            .slice(0, 6)
                            .map((tool, index) => (
                              <motion.div
                                key={`top-rated-${tool.id}`}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1, duration: 0.5 }}
                                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow"
                              >
                                <div className="p-6">
                                  <div className="flex items-start justify-between mb-4">
                                    <div>
                                      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">{tool.name}</h3>
                                      <span className="inline-block px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-full">
                                        {tool.category}
                                      </span>
                                    </div>
                                    <div className="flex items-center bg-yellow-100 dark:bg-yellow-900/30 px-2 py-1 rounded-full">
                                      <svg className="w-4 h-4 text-yellow-500 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                      </svg>
                                      <span className="text-sm font-semibold text-yellow-800 dark:text-yellow-200">
                                        {tool.rating}
                                      </span>
                                    </div>
                                  </div>
                                  <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">{tool.description}</p>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-500 dark:text-gray-400">{tool.dailyUsers} users</span>
                                    <button 
                                      onClick={() => window.open(tool.url, '_blank')}
                                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                    >
                                      Visit Tool
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                        </div>
                      </section>

                      {/* How Toolva Works Section */}
                      <section className="mb-20">
                        <div className="text-center mb-16">
                          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">How Toolva Works</h2>
                          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                            Discover the perfect AI tools in just a few simple steps
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                          {[
                            { step: '1', title: 'Search & Browse', desc: 'Use our smart search or browse by category to find relevant AI tools' },
                            { step: '2', title: 'Compare Features', desc: 'View detailed comparisons and read community reviews to evaluate options' },
                            { step: '3', title: 'Save Favorites', desc: 'Bookmark your preferred tools and organize them into collections' },
                            { step: '4', title: 'Stay Updated', desc: 'Get notified about new tools and updates in your areas of interest' }
                          ].map((step, index) => (
                            <motion.div
                              key={step.step}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1, duration: 0.5 }}
                              className="text-center relative"
                            >
                              <div className="relative mb-6">
                                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto">
                                  {step.step}
                                </div>
                                {index < 3 && (
                                  <div className="hidden md:block absolute top-8 left-full w-full h-0.5 bg-gray-200 dark:bg-gray-700 transform -translate-y-1/2"></div>
                                )}
                              </div>
                              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">{step.title}</h3>
                              <p className="text-gray-600 dark:text-gray-400">{step.desc}</p>
                            </motion.div>
                          ))}
                        </div>
                      </section>

                      {/* Community Picks Section */}
                      <section className="mb-20">
                        <div className="flex items-center justify-between mb-12">
                          <div>
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Editor's Choice</h2>
                            <p className="text-gray-600 dark:text-gray-400 mt-2">Curated picks from our AI experts</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {tools
                            .filter(tool => tool.featured)
                            .slice(0, 4)
                            .map((tool, index) => (
                              <motion.div
                                key={`editor-${tool.id}`}
                                initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1, duration: 0.5 }}
                                className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow"
                              >
                                <div className="flex items-start">
                                  <div className="flex-shrink-0 mr-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center text-white font-bold">
                                      {tool.name.charAt(0)}
                                    </div>
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center justify-between mb-2">
                                      <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{tool.name}</h3>
                                      <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-xs font-medium rounded-full">
                                        Editor's Pick
                                      </span>
                                    </div>
                                    <p className="text-gray-600 dark:text-gray-400 mb-4">{tool.description}</p>
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center">
                                        <div className="flex text-yellow-400">
                                          {[...Array(5)].map((_, i) => (
                                            <svg key={i} className={`w-4 h-4 ${i < Math.floor(tool.rating) ? 'text-yellow-400' : 'text-gray-300'}`} fill="currentColor" viewBox="0 0 20 20">
                                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                          ))}
                                        </div>
                                        <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">{tool.rating} rating</span>
                                      </div>
                                      <button 
                                        onClick={() => window.open(tool.url, '_blank')}
                                        className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
                                      >
                                        Explore
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                        </div>
                      </section>

                      {/* Newsletter Section */}
                      <section className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 md:p-12 text-white mb-16">
                        <div className="max-w-4xl mx-auto text-center">
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                          >
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">Stay Ahead of AI Trends</h2>
                            <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                              Join thousands of AI enthusiasts getting weekly updates on new tools, industry insights, and expert recommendations.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 max-w-xl mx-auto">
                              <input
                                type="email"
                                placeholder="Enter your email address"
                                className="flex-1 px-6 py-4 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-white placeholder-gray-500"
                              />
                              <button className="px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors whitespace-nowrap">
                                Subscribe Now
                              </button>
                            </div>
                            <p className="text-blue-200 text-sm mt-4">No spam, unsubscribe anytime. Join 10,000+ subscribers.</p>
                          </motion.div>
                        </div>
                      </section>
                    </motion.div>
                  )}
                  {view === 'finder' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <ToolFinder tools={tools} />
                    </Suspense>
                  )}
                  {view === 'compare' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <CompareTools tools={tools} />
                    </Suspense>
                  )}
                  {view === 'personas' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <PersonaRecommendations tools={tools} />
                    </Suspense>
                  )}
                  {view === 'prompts' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <PromptExplorer />
                    </Suspense>
                  )}
                  {view === 'workflows' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <WorkflowBuilder tools={tools} />
                    </Suspense>
                  )}
                  {view === 'learning' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <AILearningHub />
                    </Suspense>
                  )}
                  {view === 'dictionary' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <AITermsDictionary />
                    </Suspense>
                  )}
                  {view === 'weekly' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <WeeklyRecommendations tools={tools} />
                    </Suspense>
                  )}
                  {view === 'submit' && (
                    <Suspense fallback={<LoadingSpinner />}>
                      <SubmitTool onClose={() => setView('grid')} />
                    </Suspense>
                  )}
                </div>
              </main>
            } />
          </Routes>

          <Suspense fallback={<LoadingSpinner />}>
            <Footer />
          </Suspense>
        </div>

        {showAuthModal && (
          <AuthModal onClose={() => setShowAuthModal(false)} />
        )}

        {/* Mobile Navigation */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 z-40">
          <nav className="grid grid-cols-5 gap-1 p-2">
            {navItems.slice(0, 5).map(item => (
              <button
                key={item.label}
                onClick={() => setView(item.view as any)}
                className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all ${
                  view === item.view
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : 'text-gray-400 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-xs mt-1">{item.label}</span>
              </button>
            ))}
          </nav>
          <nav className="grid grid-cols-5 gap-1 p-2 border-t border-gray-200 dark:border-gray-700">
            {navItems.slice(5).map(item => (
              <button
                key={item.label}
                onClick={() => setView(item.view as any)}
                className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all ${
                  view === item.view
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : 'text-gray-400 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-xs mt-1">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </Router>
  );
}

export default App;