import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import runway1 from './assets/images/fesmoda_runway_1_1784851295700.jpg';
import runway2 from './assets/images/fesmoda_runway_2_1784851308938.jpg';
import runway3 from './assets/images/fesmoda_runway_3_1784851319563.jpg';
import { 
  Vote as VoteIcon, 
  Users, 
  LayoutDashboard, 
  Info, 
  Mail, 
  Handshake, 
  Menu, 
  X, 
  ChevronRight, 
  BarChart3, 
  Settings as SettingsIcon,
  LogOut,
  User as UserIcon,
  CreditCard,
  Smartphone,
  Phone,
  Trophy,
  Award,
  Bell,
  CheckCircle2,
  Search,
  Tag,
  BookOpen,
  Edit as EditIcon,
  Plus,
  Trash2,
  LogIn,
  MapPin,
  MessageSquare,
  ChevronLeft,
  Wallet,
  ArrowUpRight,
  PanelLeftClose,
  PanelLeftOpen,
  DollarSign,
  Building2,
  Download,
  RefreshCw,
  Clock,
  XCircle,
  AlertTriangle,
  Printer,
  FileText,
  Filter,
  Share2,
  Copy,
  ExternalLink,
  Globe
} from 'lucide-react';
import { auth, db } from './firebase';
import { seedDatabase } from './seedData';
import { onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, onSnapshot, query, orderBy, getDocFromServer, where, updateDoc, increment, getDocs, deleteDoc, addDoc, writeBatch } from 'firebase/firestore';


enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.warn('Firestore Notice:', errInfo.operationType, errInfo.path, errInfo.error);
  // Do not throw unhandled exceptions for list or get operations (e.g., quota limits exceeded)
  // to ensure local cache state keeps the app operational smoothly.
  if (operationType === OperationType.CREATE || operationType === OperationType.UPDATE || operationType === OperationType.DELETE) {
    if (errInfo.error.includes('Quota limit exceeded')) {
      alert("Note : La limite de requêtes Firestore de la journée est atteinte. Les actions en écriture seront resynchronisées sous peu.");
    }
  }
}
import { UserProfile, Candidate, Settings, Vote, AppNotification, Blog, Prize, Partner, ContactMessage, PartnerRequest, Withdrawal } from './types';
import { cn } from './lib/utils';

const VOTE_GOAL = 2000;

const adminEmails = ['contact@fesmoda.online', 'contact@fesmoda.com', 'kaelsandeofficiel480@gmail.com', 'adminfesmoda@fesmoda.com', 'fesmodaadmin@fesmoda.com'];
const isAdminEmail = (email: string | null) => email ? adminEmails.includes(email.toLowerCase()) : false;

// --- Components ---

const Navbar = ({ user, onLogin, notifications }: { user: UserProfile | null, onLogin: () => void, notifications: AppNotification[] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const location = useLocation();

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = async () => {
    for (const n of notifications) {
      if (!n.read) {
        await updateDoc(doc(db, 'notifications', n.id), { read: true });
      }
    }
  };

  const navItems = [
    { name: 'Accueil', path: '/', icon: <ChevronRight className="w-4 h-4" /> },
    { name: 'Candidats', path: '/candidates', icon: <Users className="w-4 h-4" /> },
    { name: 'Actualités', path: '/actualites', icon: <BookOpen className="w-4 h-4" /> },
    { name: 'Stats Live', path: '/stats', icon: <BarChart3 className="w-4 h-4" /> },
    { name: 'Qui sommes-nous?', path: '/about', icon: <Info className="w-4 h-4" /> },
    { name: 'Partenaires', path: '/partners', icon: <Handshake className="w-4 h-4" /> },
    { name: 'Contact', path: '/contact', icon: <Mail className="w-4 h-4" /> },
    ...(!user ? [{ name: 'Connexion', path: '/login', icon: <LogIn className="w-4 h-4" /> }] : []),
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2">
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="text-2xl font-bold bg-gradient-to-r from-pink-600 to-rose-400 bg-clip-text text-transparent"
              >
                FESMODA
              </motion.div>
            </Link>
            <span className="hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-1 bg-pink-50 text-pink-700 text-xs font-mono font-bold rounded-full border border-pink-200/80 shadow-xs">
              <Globe className="w-3 h-3 text-pink-500" />
              <span>fesmoda.online</span>
              <span className="text-gray-400 font-normal">{location.pathname}</span>
            </span>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-pink-600",
                  location.pathname === item.path ? "text-pink-600" : "text-gray-600"
                )}
              >
                {item.name}
              </Link>
            ))}
            {user ? (
              <div className="flex items-center space-x-4">
                {/* Notification Bell */}
                <div className="relative">
                  <button 
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      if (!showNotifications && unreadCount > 0) markAllAsRead();
                    }}
                    className="p-2 text-gray-400 hover:text-pink-600 transition-colors relative"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-pink-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {showNotifications && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-80 bg-white rounded-3xl shadow-2xl border border-pink-100 overflow-hidden"
                      >
                        <div className="p-4 border-b border-pink-50 bg-pink-50/50 flex justify-between items-center">
                          <h3 className="font-bold text-gray-900">Notifications</h3>
                          <span className="text-[10px] font-bold text-pink-600 uppercase tracking-widest">{notifications.length} Total</span>
                        </div>
                        <div className="max-h-96 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <div className="p-8 text-center text-gray-400 text-sm italic">
                              Aucune notification
                            </div>
                          ) : (
                            notifications.map(n => (
                              <div key={n.id} className={cn("p-4 border-b border-pink-50 transition-colors", !n.read ? "bg-pink-50/30" : "hover:bg-gray-50")}>
                                <div className="flex items-start space-x-3">
                                  <div className={cn("mt-1 w-2 h-2 rounded-full flex-shrink-0", n.type === 'vote' ? "bg-green-500" : n.type === 'status' ? "bg-blue-500" : "bg-pink-500")} />
                                  <div>
                                    <p className="text-sm font-bold text-gray-900">{n.title}</p>
                                    <p className="text-xs text-gray-600 mt-1">{n.message}</p>
                                    <p className="text-[10px] text-gray-400 mt-2">{new Date(n.createdAt).toLocaleDateString()} à {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <Link
                  to="/profile"
                  className="p-2 text-gray-400 hover:text-pink-600 transition-colors"
                  title="Mon Profil"
                >
                  <UserIcon className="w-5 h-5" />
                </Link>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className="flex items-center space-x-2 px-4 py-2 rounded-full bg-pink-600 text-white text-sm font-medium hover:bg-pink-700 transition-all shadow-lg shadow-pink-200"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>
                <button 
                  onClick={() => signOut(auth)}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  title="Déconnexion"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link 
                to="/login"
                className="px-6 py-2 rounded-full border-2 border-pink-600 text-pink-600 text-sm font-medium hover:bg-pink-50 transition-all"
              >
                Connexion
              </Link>
            )}
          </div>

          <div className="md:hidden flex items-center space-x-4">
            {user && unreadCount > 0 && (
              <div className="w-2 h-2 bg-pink-600 rounded-full animate-pulse" />
            )}
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600">
              {isOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden bg-white border-b border-pink-100 px-4 py-6 space-y-4"
          >
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className="block text-lg font-medium text-gray-700 hover:text-pink-600"
              >
                {item.name}
              </Link>
            ))}
            {user && (
              <>
                <Link
                  to="/profile"
                  onClick={() => setIsOpen(false)}
                  className="block text-lg font-medium text-gray-700 hover:text-pink-600"
                >
                  Mon Profil
                </Link>
                <button 
                  onClick={() => {
                    signOut(auth);
                    setIsOpen(false);
                  }}
                  className="w-full text-left text-lg font-medium text-red-500 hover:text-red-600 pt-4 border-t border-gray-100"
                >
                  Déconnexion
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

// --- Pages ---

interface Slide {
  image: string;
  title: string;
  subtitle: string;
  desc: string;
  badge: string;
}

const slides: Slide[] = [
  {
    image: runway1,
    title: "FESMODA 2026",
    subtitle: "L'Événement de Mode & d'Art Incontournable.",
    desc: "Soutenez la créativité locale en votant pour l'excellence et l'élégance de nos créateurs africains sur les podiums.",
    badge: "Édition 2026"
  },
  {
    image: runway2,
    title: "ART ET IDENTITÉ",
    subtitle: "La mode comme un langage universel.",
    desc: "Explorez des créations uniques qui fusionnent traditions ancestrales et tendances modernes lors des défilés haute couture.",
    badge: "Créativité & Innovation"
  },
  {
    image: runway3,
    title: "VOTRE VOTE COMPTE",
    subtitle: "Soutenez vos créateurs préférés.",
    desc: "Chaque vote propulse un artiste ou designer africain vers la scène internationale et le PRIX D'OR.",
    badge: "Propulsion de Talents"
  }
];

const defaultBlogs: Blog[] = [];

const HeroSlider = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative h-[85vh] min-h-[600px] flex items-center justify-center overflow-hidden bg-black">
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="absolute inset-0 z-0"
        >
          <img 
            src={slides[current].image} 
            alt={slides[current].title} 
            className="w-full h-full object-cover object-top"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-white" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 max-w-7xl mx-auto px-4 text-center text-white">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-pink-600 text-[10px] font-black uppercase tracking-widest mb-6 shadow-md">
              {slides[current].badge}
            </span>
            <h1 className="text-5xl md:text-8xl font-black leading-tight mb-4 drop-shadow-2xl uppercase tracking-tight">
              {slides[current].title}
            </h1>
            <p className="text-xl md:text-3xl text-pink-100 font-bold max-w-3xl mx-auto mb-4 drop-shadow-lg leading-relaxed">
              {slides[current].subtitle}
            </p>
            <p className="text-sm md:text-base text-gray-200 max-w-2xl mx-auto mb-10 font-medium drop-shadow-md">
              {slides[current].desc}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/candidates" className="w-full sm:w-auto px-10 py-4 bg-pink-600 text-white rounded-2xl font-bold text-lg shadow-2xl shadow-pink-900/20 hover:scale-105 hover:bg-pink-700 transition-all">
                Voter Maintenant
              </Link>
              <Link to="/about" className="w-full sm:w-auto px-10 py-4 bg-white/10 backdrop-blur-md border border-white/30 text-white rounded-2xl font-bold text-lg hover:bg-white/20 transition-colors">
                En savoir plus
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Slide Indicators */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex space-x-3 bg-black/20 backdrop-blur-md px-4 py-2 rounded-full">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrent(idx)}
            className={cn(
              "w-3 h-3 rounded-full transition-all duration-300",
              idx === current ? "bg-pink-600 w-8" : "bg-white/50 hover:bg-white"
            )}
            aria-label={`Slide ${idx + 1}`}
          />
        ))}
      </div>

      {/* Prev/Next arrows */}
      <button 
        onClick={() => setCurrent((prev) => (prev - 1 + slides.length) % slides.length)}
        className="absolute left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center backdrop-blur-sm transition-colors opacity-0 md:opacity-100"
      >
        &#8592;
      </button>
      <button 
        onClick={() => setCurrent((prev) => (prev + 1) % slides.length)}
        className="absolute right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center backdrop-blur-sm transition-colors opacity-0 md:opacity-100"
      >
        &#8594;
      </button>
    </div>
  );
};

const Home = ({ blogs, prizes, partners }: { blogs: Blog[], prizes: Prize[], partners: Partner[] }) => {
  const displayBlogs = blogs.length > 0 ? blogs : defaultBlogs;
  return (
    <div className="relative">
      {/* Slider Header */}
      <HeroSlider />

    {/* Features Section */}
    <div className="max-w-7xl mx-auto px-4 py-24">
      <div className="grid md:grid-cols-3 gap-12">
        <motion.div 
          whileHover={{ y: -10 }}
          className="text-center p-8 rounded-3xl bg-gray-50 border border-gray-100"
        >
          <div className="w-16 h-16 bg-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Users className="text-pink-600 w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-4">Talents Locaux</h3>
          <p className="text-gray-600">Découvrez les meilleurs créateurs et artistes qui façonnent l'avenir de la mode.</p>
        </motion.div>
        <motion.div 
          whileHover={{ y: -10 }}
          className="text-center p-8 rounded-3xl bg-gray-50 border border-gray-100"
        >
          <div className="w-16 h-16 bg-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <VoteIcon className="text-pink-600 w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-4">Vote Transparent</h3>
          <p className="text-gray-600">Un système de vote sécurisé et équitable pour garantir l'intégrité de l'événement.</p>
        </motion.div>
        <motion.div 
          whileHover={{ y: -10 }}
          className="text-center p-8 rounded-3xl bg-gray-50 border border-gray-100"
        >
          <div className="w-16 h-16 bg-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Handshake className="text-pink-600 w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-4">Partenariats</h3>
          <p className="text-gray-600">Une collaboration étroite avec les acteurs majeurs pour propulser nos talents.</p>
        </motion.div>
      </div>
    </div>

    {/* Prizes Section */}
    <div className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">Nos Récompenses</h2>
          <p className="text-pink-600 font-bold uppercase tracking-widest text-sm">Prix à gagner pour cette édition</p>
        </div>
        
        {prizes.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {prizes.map((prize, i) => (
              <motion.div
                key={prize.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white rounded-3xl overflow-hidden shadow-lg border border-pink-50 hover:shadow-2xl transition-all group flex flex-col h-full"
              >
                <div className="aspect-[4/3] overflow-hidden bg-gray-50 relative shrink-0">
                  <img
                    src={prize.image || "https://images.unsplash.com/photo-1561406636-b8029a7a81cf?auto=format&fit=crop&w=1600&q=80"}
                    alt={prize.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-4 left-4 bg-pink-600 text-white text-xs font-black px-3 py-1.5 rounded-full shadow">
                    N° {i + 1}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{prize.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{prize.description}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative rounded-[3rem] overflow-hidden shadow-2xl border border-pink-100 max-w-5xl mx-auto group"
          >
            <img 
              src="https://images.unsplash.com/photo-1561406636-b8029a7a81cf?auto=format&fit=crop&w=1600&q=80" 
              alt="Prix FESMODA 2026" 
              className="w-full h-auto group-hover:scale-105 transition-transform duration-700"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end justify-center p-8 md:p-16">
              <div className="text-center max-w-2xl">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <h3 className="text-white text-3xl md:text-5xl font-black mb-6 drop-shadow-2xl">
                    iPhone, Enveloppes Financières, Formations & Plus
                  </h3>
                  <p className="text-pink-100 text-lg font-medium drop-shadow-lg">
                    Récompenser l'excellence et propulser les nouveaux talents de la mode béninoise.
                  </p>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>

    {/* Partners Section */}
    <div className="py-24 bg-gray-50 border-y border-pink-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">Nos Partenaires</h2>
          <p className="text-pink-600 font-bold uppercase tracking-widest text-sm">Ils soutiennent l'excellence créative</p>
        </div>

        {partners.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 items-center justify-center">
            {partners.map((partner, i) => (
              <motion.a
                href={partner.websiteUrl || "#"}
                target={partner.websiteUrl ? "_blank" : undefined}
                rel="noopener noreferrer"
                key={partner.id}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 6) * 0.05 }}
                className="bg-white p-6 rounded-3xl border border-pink-50 shadow-sm hover:shadow-md hover:border-pink-200 transition-all flex flex-col items-center justify-center h-32 group relative overflow-hidden"
              >
                {partner.logo ? (
                  <img
                    src={partner.logo}
                    alt={partner.name}
                    className="max-h-16 max-w-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="font-bold text-gray-400 group-hover:text-pink-600 transition-colors text-center text-sm">{partner.name}</span>
                )}
                <span className="absolute bottom-1.5 text-[8px] uppercase tracking-wider font-bold text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
                  {partner.category}
                </span>
              </motion.a>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400 italic">
            Partenaires officiels en cours de déploiement pour l'édition 2026.
          </div>
        )}
      </div>
    </div>

    {/* Blog Section */}
    <div className="bg-pink-50/50 py-24">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900">Actualités & Blog</h2>
          <p className="text-gray-500 mt-2">Suivez le lancement de FESMODA ÉDITION 2026.</p>
        </div>
        
        {blogs.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-pink-100 text-center max-w-2xl mx-auto shadow-sm">
            <BookOpen className="w-12 h-12 text-pink-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune actualité publiée</h3>
            <p className="text-gray-500 text-sm">Les articles et actualités officielles de FESMODA apparaissent ici au fur et à mesure de leur publication par l'équipe d'organisation.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {blogs.map((post, i) => (
              <motion.div 
                key={post.id || i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white rounded-3xl overflow-hidden shadow-sm border border-pink-100 hover:shadow-xl transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video overflow-hidden">
                    <img 
                      src={post.image} 
                      alt={post.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-6">
                    <span className="text-pink-600 text-xs font-bold uppercase tracking-wider">{post.date}</span>
                    <h3 className="text-xl font-bold mt-2 mb-3 text-gray-900">{post.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-3">{post.content}</p>
                  </div>
                </div>
                <div className="p-6 pt-0">
                  <Link 
                    to={`/blog/${post.id}`}
                    className="text-pink-600 font-bold text-sm inline-flex items-center hover:translate-x-2 transition-transform"
                  >
                    Lire la suite <ChevronRight className="w-4 h-4 ml-1" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);
};

const BlogsPage = ({ blogs }: { blogs: Blog[] }) => {
  return (
    <div className="pt-28 pb-20 px-4 max-w-7xl mx-auto min-h-screen">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-pink-50 text-pink-700 text-xs font-bold uppercase tracking-wider mb-4 border border-pink-100">
          <BookOpen className="w-3.5 h-3.5 text-pink-500" />
          <span>Journal & Actualités</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">Toutes les Actualités FESMODA</h1>
        <p className="text-gray-600 mt-4 text-base">Découvrez les derniers communiqués, annonces et histoires de la mode et de l'art.</p>
      </div>

      {blogs.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-pink-100 text-center max-w-2xl mx-auto shadow-sm">
          <BookOpen className="w-12 h-12 text-pink-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune actualité publiée</h3>
          <p className="text-gray-500 text-sm">Les articles et actualités officielles de FESMODA seront affichés ici dès leur publication.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogs.map((post, i) => (
            <motion.div 
              key={post.id || i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-3xl overflow-hidden shadow-sm border border-pink-100 hover:shadow-xl transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="aspect-video overflow-hidden">
                  <img 
                    src={post.image} 
                    alt={post.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-6">
                  <span className="text-pink-600 text-xs font-bold uppercase tracking-wider">{post.date}</span>
                  <h3 className="text-xl font-bold mt-2 mb-3 text-gray-900 leading-snug">{post.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">{post.content}</p>
                </div>
              </div>
              <div className="p-6 pt-0">
                <Link 
                  to={`/blog/${post.id}`}
                  className="text-pink-600 font-bold text-sm inline-flex items-center hover:translate-x-2 transition-transform"
                >
                  Lire la suite <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

const BlogPostPage = ({ blogs }: { blogs: Blog[] }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const blog = blogs.find(b => b.id === id);

  if (!blog) {
    return (
      <div className="pt-32 pb-20 px-4 max-w-4xl mx-auto text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Article non trouvé</h1>
        <p className="text-gray-500 mb-8">Cet article n'existe pas ou a été retiré.</p>
        <Link to="/actualites" className="px-6 py-3 bg-pink-600 text-white rounded-2xl font-bold hover:bg-pink-700 transition-colors">
          Retour aux actualités
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 px-4 max-w-4xl mx-auto min-h-screen">
      <button 
        onClick={() => navigate(-1)} 
        className="inline-flex items-center space-x-2 text-pink-600 font-bold text-sm mb-8 hover:underline cursor-pointer"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span>Retour aux actualités</span>
      </button>

      <article className="bg-white rounded-3xl border border-pink-100 shadow-lg overflow-hidden">
        {blog.image && (
          <div className="w-full h-80 sm:h-96 relative overflow-hidden bg-gray-100">
            <img 
              src={blog.image} 
              alt={blog.title} 
              className="w-full h-full object-cover" 
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        <div className="p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-pink-600">
            <span className="px-3 py-1 bg-pink-50 rounded-full border border-pink-100">{blog.date}</span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-600">Par {blog.author || 'Équipe FESMODA'}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-gray-900 leading-tight">{blog.title}</h1>

          <div className="w-16 h-1 bg-pink-600 rounded-full" />

          <div className="text-gray-700 text-base sm:text-lg leading-relaxed whitespace-pre-line space-y-4 pt-2">
            {blog.content}
          </div>

          <div className="pt-8 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-gray-400">
              Publication officielle FESMODA 2026
            </div>
            <Link 
              to="/candidates" 
              className="px-6 py-3 bg-pink-600 text-white rounded-xl font-bold text-sm hover:bg-pink-700 transition-colors shadow-md shadow-pink-200"
            >
              Découvrir les Candidats
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
};

const ContactPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const contactId = doc(collection(db, 'contacts')).id;
      await setDoc(doc(db, 'contacts', contactId), {
        id: contactId,
        name,
        email,
        subject,
        message,
        createdAt: new Date().toISOString(),
        read: false
      });
      setSuccess(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      console.error("Error submitting contact form:", err);
      setError("Une erreur s'est produite lors de l'envoi de votre message. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-32 pb-24 px-4 max-w-7xl mx-auto">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-4xl md:text-5xl font-black text-gray-900 uppercase tracking-tight mb-4 animate-fade-in">Nous Contacter</h1>
        <p className="text-lg text-gray-600 leading-relaxed">
          Une question ? Un projet de partenariat ? N'hésitez pas à nous écrire. L'équipe FESMODA vous répondra dans les plus brefs délais.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-12 max-w-6xl mx-auto">
        {/* Contact Info Sidebar */}
        <div className="lg:col-span-2 bg-gradient-to-br from-pink-600 to-rose-500 rounded-[3rem] p-8 md:p-12 text-white shadow-xl flex flex-col justify-between relative overflow-hidden h-full min-h-[400px]">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
          
          <div className="relative space-y-8">
            <div>
              <h3 className="text-2xl font-black uppercase tracking-tight mb-2">FESMODA 2026</h3>
              <p className="text-pink-100 text-sm">Le carrefour de l'excellence et de la mode africaine à Cotonou.</p>
            </div>

            <div className="space-y-6">
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 rounded-2xl shrink-0">
                  <Mail className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-pink-200 font-bold uppercase tracking-wider">Email</p>
                  <a href="mailto:contact@fesmoda.online" className="font-bold hover:underline">contact@fesmoda.online</a>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 rounded-2xl shrink-0">
                  <Phone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-pink-200 font-bold uppercase tracking-wider">Téléphone / WhatsApp</p>
                  <a href="tel:+2290147379395" className="font-bold hover:underline">+229 01 47 37 93 95</a>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-white/10 rounded-2xl shrink-0">
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-pink-200 font-bold uppercase tracking-wider">Adresse</p>
                  <p className="font-bold">Abomey-Calavi, Bénin</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative pt-8 border-t border-white/20 mt-8">
            <p className="text-xs text-pink-100 font-medium">
              Suivez-nous sur nos réseaux sociaux pour ne rien rater des coulisses de l'édition 2026 !
            </p>
          </div>
        </div>

        {/* Contact Form Container */}
        <div className="lg:col-span-3 bg-white rounded-[3rem] border border-pink-50 shadow-xl p-8 md:p-12">
          {success ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-12 space-y-6"
            >
              <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Message Envoyé !</h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  Merci d'avoir contacté FESMODA. Votre message a été transmis avec succès à notre équipe d'administration.
                </p>
              </div>
              <button 
                onClick={() => setSuccess(false)}
                className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-2xl transition-colors shadow-sm"
              >
                Envoyer un autre message
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight mb-2 flex items-center gap-2">
                <MessageSquare className="w-6 h-6 text-pink-600" />
                <span>Formulaire de Contact</span>
              </h2>
              
              {error && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-sm font-medium rounded-2xl">
                  {error}
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Nom Complet</label>
                  <input 
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                    placeholder="Ex: Jean Dupont"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Adresse Email</label>
                  <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                    placeholder="Ex: jean.dupont@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Sujet du Message</label>
                <input 
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                  placeholder="Ex: Proposition artistique / Demande d'informations"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Votre Message</label>
                <textarea 
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50 resize-none"
                  placeholder="Écrivez votre message ici..."
                />
              </div>

              <button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full py-4 bg-pink-600 hover:bg-pink-700 text-white rounded-2xl font-bold transition-all shadow hover:shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center space-x-2">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Envoi en cours...</span>
                  </span>
                ) : (
                  <span>Envoyer mon Message</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

const PrivacyPage = () => {
  return (
    <div className="pt-28 pb-20 px-4 max-w-5xl mx-auto min-h-screen">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-pink-600 via-rose-600 to-purple-700 rounded-[2.5rem] p-8 md:p-12 text-white shadow-xl mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold uppercase tracking-wider mb-4">
            <Info className="w-3.5 h-3.5" />
            <span>Document Officiel FESMODA</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Politique de Confidentialité</h1>
          <p className="text-pink-100 text-sm md:text-base leading-relaxed">
            Chez FESMODA, nous faisons de la sécurité de vos données personnelles et de la transparence de nos services une priorité absolue.
          </p>
          <div className="mt-6 pt-6 border-t border-white/20 text-xs text-pink-200">
            Dernière mise à jour : 23 Juillet 2026 • Version 2.4
          </div>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="grid md:grid-cols-4 gap-8">
        {/* Quick Nav Sidebar */}
        <div className="hidden md:block col-span-1 space-y-2 sticky top-28 h-fit">
          <p className="text-xs font-extrabold uppercase tracking-widest text-pink-600 mb-3">Sommaire</p>
          <a href="#collecte" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">1. Collecte des Données</a>
          <a href="#utilisation" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">2. Utilisation & Finalité</a>
          <a href="#securite" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">3. Sécurité des Paiements</a>
          <a href="#conservation" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">4. Conservation & Partage</a>
          <a href="#droits" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">5. Vos Droits & Contacts</a>
        </div>

        {/* Content Body */}
        <div className="md:col-span-3 space-y-8 text-gray-700 leading-relaxed text-sm md:text-base">
          {/* Section 1 */}
          <div id="collecte" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">1</span>
              <span>Collecte des Informations Personnelles</span>
            </h2>
            <p className="text-gray-600 text-sm">
              Dans le cadre de l'organisation du concours FESMODA et de la gestion des votes du public, nous collectons les catégories de données suivantes :
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600">
              <li><strong className="text-gray-900">Pour les candidats :</strong> Nom, prénom, adresse e-mail, numéro de téléphone, photos de profil, biographie et domaine artistique. Les candidats n'ont pas à fournir de coordonnées bancaires ou Mobile Money : les meilleurs candidats seront qualifiés pour la grande finale FESMODA où les vainqueurs et lauréats recevront leurs prix et récompenses officielles.</li>
              <li><strong className="text-gray-900">Pour les votants :</strong> Numéro de téléphone Mobile Money utilisé pour valider la transaction, adresse email (si fournie) pour l'envoi du reçu, et identifiants uniques de transaction générés par la passerelle de paiement FedaPay.</li>
              <li><strong className="text-gray-900">Pour les visiteurs :</strong> Données de navigation anonymes (adresse IP, type de navigateur) collectées à des fins d'optimisation technique.</li>
            </ul>
          </div>

          {/* Section 2 */}
          <div id="utilisation" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">2</span>
              <span>Utilisation et Finalités des Données</span>
            </h2>
            <p className="text-gray-600 text-sm">Vos informations sont exclusivement traitées aux fins suivantes :</p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Authentification & Gestion</h3>
                <p className="text-xs text-gray-500">Création et gestion sécurisée des profils candidats et accès à l'espace candidat.</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Validation des Votes</h3>
                <p className="text-xs text-gray-500">Prise en compte en temps réel des votes payants et attribution des voix aux candidats.</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Qualifications & Prix</h3>
                <p className="text-xs text-gray-500">Attribution des places pour la grande finale et remise des prix officiels aux lauréats.</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Communications Officielles</h3>
                <p className="text-xs text-gray-500">Envoi de notifications relatives au concours, aux résultats et aux événements FESMODA.</p>
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div id="securite" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">3</span>
              <span>Sécurité des Transactions & Protections FinTech</span>
            </h2>
            <p className="text-gray-600 text-sm">
              Toutes les opérations financières (recharge de crédits de vote, paiement Mobile Money, cartes bancaires) sont opérées via le partenaire de paiement agréé <strong className="text-gray-900">FedaPay</strong>.
            </p>
            <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl text-emerald-900 text-xs md:text-sm space-y-1">
              <p className="font-bold">🔒 Aucun stockage de code PIN ou de données bancaires sensibles</p>
              <p className="text-emerald-700">FESMODA ne stocke jamais les codes secrets Mobile Money (MTN, Moov, Celtiis, Wave) ni les numéros complets de cartes bancaires sur ses serveurs.</p>
            </div>
          </div>

          {/* Section 4 */}
          <div id="conservation" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">4</span>
              <span>Conservation & Non-Divulgation</span>
            </h2>
            <p className="text-gray-600 text-sm">
              FESMODA conserve vos données personnelles pour la durée stricte nécessaire au bon déroulement de l'édition en cours du concours et au respect de ses obligations légales de comptabilité.
            </p>
            <p className="text-gray-600 text-sm">
              Vos informations personnelles ne seront <strong className="text-gray-900">jamais vendues, louées ou cédées</strong> à des tiers à des fins commerciales sans votre consentement explicite préalable.
            </p>
          </div>

          {/* Section 5 */}
          <div id="droits" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">5</span>
              <span>Vos Droits et Contact</span>
            </h2>
            <p className="text-gray-600 text-sm">
              Conformément à la législation sur la protection des données à caractère personal, vous disposez d'un droit d'accès, de rectification, de suppression et d'opposition concernant vos données.
            </p>
            <div className="p-4 bg-pink-50/60 border border-pink-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-gray-900">Délégué à la Protection des Données FESMODA</p>
                <p className="text-xs text-pink-600 font-bold mt-0.5">contact@fesmoda.online</p>
              </div>
              <Link 
                to="/contact" 
                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-1.5"
              >
                <span>Exercer mes droits</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TermsPage = () => {
  return (
    <div className="pt-28 pb-20 px-4 max-w-5xl mx-auto min-h-screen">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-pink-950 rounded-[2.5rem] p-8 md:p-12 text-white shadow-xl mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-bold uppercase tracking-wider mb-4 text-pink-300">
            <Info className="w-3.5 h-3.5" />
            <span>Règlement Officiel FESMODA</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Conditions Générales & Règlement</h1>
          <p className="text-gray-300 text-sm md:text-base leading-relaxed">
            Modalités d'utilisation de la plateforme, participation des candidats, règles de vote et critères d'éligibilité pour l'événement FESMODA.
          </p>
          <div className="mt-6 pt-6 border-t border-white/10 text-xs text-gray-400">
            Dernière révision : 23 Juillet 2026 • Applicable à l'Édition 2026
          </div>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="grid md:grid-cols-4 gap-8">
        {/* Quick Nav Sidebar */}
        <div className="hidden md:block col-span-1 space-y-2 sticky top-28 h-fit">
          <p className="text-xs font-extrabold uppercase tracking-widest text-pink-600 mb-3">Sommaire</p>
          <a href="#objet" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">1. Objet du Service</a>
          <a href="#candidats" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">2. Engagement Candidats</a>
          <a href="#votes" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">3. Système de Vote Public</a>
          <a href="#eligibilite" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">4. Éligibilité & Prix</a>
          <a href="#retraits" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">5. Retrait Cagnottes</a>
          <a href="#propriete" className="block text-xs font-bold text-gray-600 hover:text-pink-600 p-2 rounded-xl hover:bg-pink-50 transition-colors">6. Propriété Intellectuelle</a>
        </div>

        {/* Content Body */}
        <div className="md:col-span-3 space-y-8 text-gray-700 leading-relaxed text-sm md:text-base">
          {/* Section 1 */}
          <div id="objet" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">1</span>
              <span>Objet et Acceptation des Conditions</span>
            </h2>
            <p className="text-gray-600 text-sm">
              La plateforme FESMODA (accessible via fesmoda.online) est un service en ligne dédié à la promotion de la mode, de l'artisanat d'art et des créateurs émergents.
            </p>
            <p className="text-gray-600 text-sm">
              L'accès et l'utilisation du site, que ce soit en tant que candidat, votant ou simple visiteur, impliquent l'acceptation pleine et sans réserve des présentes Conditions Générales d'Utilisation.
            </p>
          </div>

          {/* Section 2 */}
          <div id="candidats" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">2</span>
              <span>Participation et Rôle des Candidats</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600">
              <li><strong className="text-gray-900">Inscription :</strong> Tout candidat s'engage à fournir des informations exactes, vérifiables et à jour lors de la création de son profil (nom, bio, visuels).</li>
              <li><strong className="text-gray-900">Droits à l'image :</strong> En soumettant des photographies et visuels de leurs créations, les candidats déclarent en être les auteurs ou détenteurs de droits et autorisent FESMODA à les diffuser à des fins promotionnelles.</li>
              <li><strong className="text-gray-900">Respect et Éthique :</strong> Tout contenu à caractère diffamatoire, injurieux, violent ou contrefait entraînera le retrait immédiat du profil et la disqualification du candidat sans préavis.</li>
            </ul>
          </div>

          {/* Section 3 */}
          <div id="votes" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">3</span>
              <span>Règlement des Votes du Public</span>
            </h2>
            <p className="text-gray-600 text-sm">
              Les votes permettent au public de soutenir leurs candidats favoris et d'influencer le classement officiel de l'édition FESMODA :
            </p>
            <div className="space-y-3 pt-2">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Achat de Votes</h3>
                <p className="text-xs text-gray-500">Les votes s'effectuent via les canaux de paiement sécurisés FedaPay (Mobile Money MTN, Moov, Celtiis, Wave, Cartes bancaires).</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Caractère Définitif</h3>
                <p className="text-xs text-gray-500">Tout vote validé par la passerelle de paiement est ferme, irrévocable et non remboursable, sauf en cas de dysfonctionnement technique avéré imputable à la plateforme.</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-gray-900 text-sm mb-1">Lutte contre la Fraude</h3>
                <p className="text-xs text-gray-500">L'utilisation d'automates, de robots ou de cartes usurpées est strictly prohibée. FESMODA se réserve le droit d'annuler tout vote frauduleux.</p>
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div id="eligibilite" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">4</span>
              <span>Seuil d'Éligibilité et Statut Élite</span>
            </h2>
            <p className="text-gray-600 text-sm">
              Pour prétendre au titre de lauréat et débloquer l'accès aux trophées, prix en espèces et partenariats, chaque candidat doit atteindre l'objectif de votes fixé par le comité d'organisation.
            </p>
            <div className="p-4 bg-pink-50 border border-pink-100 rounded-2xl text-xs text-pink-900 font-medium">
              Une fois l'objectif atteint, le statut de l'artiste passe automatiquement à <span className="font-bold text-pink-600">Éligible Élite</span> et est soumis au jury final du FESMODA.
            </div>
          </div>

          {/* Section 5 */}
          <div id="retraits" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">5</span>
              <span>Modalités de Retrait et Décaissement</span>
            </h2>
            <p className="text-gray-600 text-sm">
              Les candidats accumulant des fonds issus de leurs votes peuvent formuler une demande de décaissement depuis leur Espace Candidat :
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600">
              <li>Les retraits sont soumis à vérification d'identité préalable et validation par le service financier.</li>
              <li>Les frais de réseau Mobile Money ou de transfert bancaire sont déduits du montant versé selon les grilles tarifaires en vigueur.</li>
              <li>Le délai habituel de traitement des retraits validés est de 24 à 72 heures ouvrées.</li>
            </ul>
          </div>

          {/* Section 6 */}
          <div id="propriete" className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center text-sm font-black">6</span>
              <span>Propriété Intellectuelle & Contact</span>
            </h2>
            <p className="text-gray-600 text-sm">
              L'ensemble des éléments constituant le site FESMODA (textes, logos, charte graphique, bases de données) est protégé par les lois relatives à la propriété intellectuelle. Toute reproduction non autorisée est formellement interdite.
            </p>
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>Pour toute demande d'assistance ou contestation :</span>
              <a href="mailto:contact@fesmoda.online" className="font-bold text-pink-600 hover:underline">contact@fesmoda.online</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const PartnersPage = ({ partners }: { partners: Partner[] }) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'platinum' | 'gold' | 'silver' | 'media'>('all');
  const [showForm, setShowForm] = useState(false);

  // Partner Request Form States
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<'platinum' | 'gold' | 'silver' | 'media' | 'other'>('platinum');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredPartners = activeCategory === 'all' 
    ? partners 
    : partners.filter(p => p.category === activeCategory);

  const categories = [
    { id: 'all', name: 'Tous' },
    { id: 'platinum', name: 'Platine' },
    { id: 'gold', name: 'Or' },
    { id: 'silver', name: 'Argent' },
    { id: 'media', name: 'Média' },
  ];

  const handlePartnerRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const requestId = doc(collection(db, 'partnerRequests')).id;
      await setDoc(doc(db, 'partnerRequests', requestId), {
        id: requestId,
        companyName,
        contactName,
        email,
        phone,
        category,
        message,
        createdAt: new Date().toISOString(),
        status: 'pending'
      });
      setSuccess(true);
      setCompanyName('');
      setContactName('');
      setEmail('');
      setPhone('');
      setCategory('platinum');
      setMessage('');
    } catch (err: any) {
      console.error("Error submitting partner request:", err);
      setError("Une erreur s'est produite lors de l'envoi de votre demande de partenariat.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-32 pb-24 px-4 max-w-7xl mx-auto animate-fade-in">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h1 className="text-4xl md:text-5xl font-black text-gray-900 uppercase tracking-tight mb-4">Nos Partenaires</h1>
        <p className="text-lg text-gray-600 leading-relaxed">
          Ils s'engagent à nos côtés pour valoriser l'excellence créative, la culture et propulser les nouveaux talents de la mode africaine.
        </p>
      </div>

      {/* Category selector */}
      <div className="flex justify-center space-x-2 mb-12 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id as any)}
            className={`px-5 py-2 rounded-full font-bold text-xs uppercase tracking-wider transition-all border ${
              activeCategory === cat.id 
                ? "bg-pink-600 text-white border-pink-600 shadow-sm" 
                : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Partners list */}
      {filteredPartners.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-16">
          {filteredPartners.map((partner) => (
            <motion.a
              key={partner.id}
              href={partner.websiteUrl || "#"}
              target={partner.websiteUrl ? "_blank" : undefined}
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-8 rounded-[2rem] border border-pink-50 shadow-sm hover:shadow-xl hover:border-pink-200 transition-all flex flex-col items-center justify-center h-44 group relative"
            >
              <div className="absolute top-4 right-4 text-[9px] font-black uppercase tracking-wider text-pink-600 bg-pink-50 px-2.5 py-1 rounded-full">
                {partner.category}
              </div>
              {partner.logo ? (
                <img
                  src={partner.logo}
                  alt={partner.name}
                  className="max-h-20 max-w-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <h3 className="font-bold text-gray-800 text-center group-hover:text-pink-600 transition-colors">{partner.name}</h3>
              )}
            </motion.a>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-pink-50/20 rounded-[2rem] border border-dashed border-pink-200 max-w-4xl mx-auto mb-16">
          <p className="text-gray-500 font-medium">Aucun partenaire enregistré dans cette catégorie pour le moment.</p>
        </div>
      )}

      {/* Call to action & Request Form */}
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="bg-gradient-to-br from-pink-600 to-rose-500 rounded-[3rem] p-8 md:p-16 text-white text-center shadow-xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
          <h2 className="text-2xl md:text-3xl font-black mb-4 uppercase tracking-tight">Devenir Partenaire</h2>
          <p className="text-pink-100 max-w-2xl mx-auto mb-8 leading-relaxed">
            Associez l'image de votre marque à l'excellence créative et touchez une large communauté de passionnés de mode et de culture.
          </p>
          <button 
            onClick={() => setShowForm(!showForm)}
            className="inline-block bg-white text-pink-600 font-bold px-8 py-4 rounded-2xl hover:bg-pink-50 transition-all shadow-md transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {showForm ? "Masquer le formulaire" : "Soumettre une demande de partenariat"}
          </button>
        </div>

        {/* Dynamic submission form */}
        <AnimatePresence>
          {showForm && (
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="bg-white rounded-[3rem] border border-pink-50 shadow-xl p-8 md:p-12"
            >
              {success ? (
                <div className="text-center py-8 space-y-6">
                  <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Demande Enregistrée !</h3>
                    <p className="text-gray-600 max-w-md mx-auto text-sm leading-relaxed">
                      Votre demande de partenariat a été enregistrée avec succès. Notre équipe analysera votre proposition et vous recontactera sous peu.
                    </p>
                  </div>
                  <button 
                    onClick={() => setSuccess(false)}
                    className="px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
                  >
                    Soumettre une autre proposition
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePartnerRequestSubmit} className="space-y-6">
                  <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
                    <Handshake className="w-6 h-6 text-pink-600" />
                    <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Demande de Partenariat Officiel</h3>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-sm font-medium rounded-2xl">
                      {error}
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">Nom de l'Entreprise / Organisation</label>
                      <input 
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                        placeholder="Ex: Entreprise S.A."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">Nom du Contact Principal</label>
                      <input 
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                        placeholder="Ex: Marie KOBE"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">Adresse Email de Contact</label>
                      <input 
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                        placeholder="Ex: contact@entreprise.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">Téléphone (avec indicatif)</label>
                      <input 
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                        placeholder="Ex: +229 97 00 00 00"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Catégorie de Partenariat Souhaitée</label>
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50"
                    >
                      <option value="platinum">Platinum / Platine (Sponsor Majeur)</option>
                      <option value="gold">Gold / Or (Sponsor Officiel)</option>
                      <option value="silver">Silver / Argent (Sponsor Classique)</option>
                      <option value="media">Partenaire Média (Presse / Radio / TV / Web)</option>
                      <option value="other">Autre collaboration / Services logistiques</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Présentez votre Proposition de Collaboration</label>
                    <textarea 
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-gray-50/50 resize-none"
                      placeholder="Comment souhaitez-vous soutenir l'événement ? (Besoins, apports matériels, financiers ou de visibilité...)"
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full py-4 bg-pink-600 hover:bg-pink-700 text-white rounded-2xl font-bold transition-all shadow-md flex items-center justify-center space-x-2"
                  >
                    {isSubmitting ? (
                      <span>Envoi de la demande...</span>
                    ) : (
                      <span>Envoyer ma Proposition de Partenariat</span>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const Candidates = ({ candidates, settings }: { candidates: Candidate[]; settings?: Settings | null }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const sortedCandidatesByVotes = useMemo(() => {
    return [...candidates].sort((a, b) => b.voteCount - a.voteCount);
  }, [candidates]);

  const availableCategories = useMemo(() => {
    const customCats = settings?.candidateCategories && settings.candidateCategories.length > 0 
      ? settings.candidateCategories 
      : ['Fashion', 'Art', 'Design'];
    const candidateCats = candidates.map(c => c.category).filter(Boolean);
    return Array.from(new Set([...customCats, ...candidateCats]));
  }, [settings, candidates]);

  const filteredCandidates = candidates.filter(candidate => {
    const matchesSearch = candidate.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || candidate.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const showEligibilityBadge = settings?.showEligibilityBadge !== false;
  const useTopRankEligibility = settings?.useTopRankEligibility === true;
  const topRankCount = settings?.topRankCount || 3;

  return (
    <div className="pt-32 pb-20 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-bold text-gray-900">Nos Candidats</h2>
        <p className="text-gray-500 mt-2">Découvrez les talents qui façonnent l'avenir de la mode.</p>
      </div>

      {/* Search Bar & Category Filters */}
      <div className="max-w-3xl mx-auto mb-16 space-y-6">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400 group-focus-within:text-pink-500 transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Rechercher un candidat par nom..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-12 pr-4 py-4 bg-white border border-pink-100 rounded-2xl focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none shadow-sm hover:shadow-md transition-all text-gray-900 placeholder:text-gray-400"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm",
              selectedCategory === 'all'
                ? "bg-pink-600 text-white shadow-pink-200"
                : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
            )}
          >
            Toutes les catégories
          </button>
          {availableCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm",
                selectedCategory === cat
                  ? "bg-pink-600 text-white shadow-pink-200"
                  : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {(searchQuery || selectedCategory !== 'all') && (
          <p className="mt-3 text-sm text-gray-500 text-center font-medium">
            {filteredCandidates.length} candidat{filteredCandidates.length > 1 ? 's' : ''} trouvé{filteredCandidates.length > 1 ? 's' : ''}
          </p>
        )}
      </div>

      {filteredCandidates.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredCandidates.map((candidate, index) => {
            const rankIndex = sortedCandidatesByVotes.findIndex(c => c.id === candidate.id);
            const rank = rankIndex !== -1 ? rankIndex + 1 : index + 1;
            const isTopRanked = useTopRankEligibility && rank <= topRankCount;
            const isEligible = candidate.isEligible || isTopRanked;

            return (
              <motion.div
                key={candidate.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group bg-white rounded-3xl border border-pink-50 overflow-hidden hover:shadow-2xl transition-all duration-300"
              >
                <Link to={`/candidate/${candidate.id}`} className="block aspect-[3/4] relative overflow-hidden">
                  <img 
                    src={candidate.photoUrl || `https://picsum.photos/seed/${candidate.id}/600/800`} 
                    alt={candidate.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  
                  {/* Category Badge */}
                  <div className="absolute top-4 right-4 px-3 py-1 bg-white/90 backdrop-blur-md rounded-full text-xs font-bold text-pink-600 shadow-sm">
                    {candidate.category}
                  </div>

                  {/* Rank Badge (Top 1 to 3) */}
                  {rank <= 3 && (
                    <div className={cn(
                      "absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-black shadow-md flex items-center space-x-1 backdrop-blur-md text-white",
                      rank === 1 ? "bg-amber-500/90 border border-amber-300" :
                      rank === 2 ? "bg-slate-500/90 border border-slate-300" :
                      "bg-amber-700/90 border border-amber-600"
                    )}>
                      <Trophy className="w-3.5 h-3.5" />
                      <span>{rank === 1 ? "1er Rang" : rank === 2 ? "2ème Rang" : "3ème Rang"}</span>
                    </div>
                  )}
                </Link>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Link to={`/candidate/${candidate.id}`} className="text-xl font-bold text-gray-900 hover:text-pink-600 transition-colors">{candidate.name}</Link>
                    
                    {/* Eligibility Badge displayed only if showEligibilityBadge is true */}
                    {showEligibilityBadge && isEligible && (
                      <span className="flex items-center space-x-1 text-[10px] font-black text-green-600 bg-green-50 px-2 py-1 rounded-full uppercase tracking-widest border border-green-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Éligible</span>
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-gray-500">
                      <BarChart3 className="w-4 h-4 text-pink-500" />
                      <span className="text-sm font-bold text-gray-900">{candidate.voteCount} votes</span>
                    </div>
                    <Link 
                      to={`/vote/${candidate.id}`}
                      className="px-6 py-2 bg-pink-600 text-white rounded-xl text-sm font-bold hover:bg-pink-700 transition-colors shadow-sm"
                    >
                      Voter
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20">
          <div className="bg-pink-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-10 h-10 text-pink-300" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">Aucun candidat trouvé</h3>
          <p className="text-gray-500 mt-2">Essayez d'ajuster votre recherche pour trouver ce que vous cherchez.</p>
          <button 
            onClick={() => setSearchQuery('')}
            className="mt-6 text-pink-600 font-bold hover:underline"
          >
            Effacer la recherche
          </button>
        </div>
      )}
    </div>
  );
};

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Une erreur est survenue.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error.includes("insufficient permissions")) {
          errorMessage = "Permissions insuffisantes. Veuillez vous reconnecter ou contacter l'administrateur.";
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="h-screen flex flex-col items-center justify-center p-4 text-center bg-pink-50">
          <X className="w-16 h-16 text-pink-600 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Oups !</h1>
          <p className="text-gray-600 mb-6 max-w-md">{errorMessage}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-pink-600 text-white rounded-xl font-bold"
          >
            Recharger la page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const LoginModal = ({ onClose, onEmailLogin, onGoogleLogin }: { onClose: () => void, onEmailLogin: (email: string, pass: string) => void, onGoogleLogin: () => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isEmailLogin, setIsEmailLogin] = useState(true);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-white w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl relative"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X className="w-6 h-6 text-gray-400" />
        </button>

        <div className="p-10 pt-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-gray-900 mb-2">Connexion</h2>
            <p className="text-gray-500">Accédez à votre espace FESMODA</p>
          </div>

          <div className="flex p-1 bg-gray-100 rounded-2xl mb-8">
            <button 
              onClick={() => setIsEmailLogin(true)}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${isEmailLogin ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Email
            </button>
            <button 
              onClick={() => setIsEmailLogin(false)}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${!isEmailLogin ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Google
            </button>
          </div>

          {isEmailLogin ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 ml-1">Identifiant ou e-mail</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Identifiant ou e-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 ml-1">Mot de passe</label>
                <div className="relative">
                  <X className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                  />
                </div>
              </div>
              <button 
                onClick={() => onEmailLogin(email, password)}
                className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold text-lg hover:bg-pink-700 transition-all shadow-lg shadow-pink-200 mt-4"
              >
                Se connecter
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <button 
                onClick={onGoogleLogin}
                className="w-full py-4 bg-white border-2 border-gray-100 text-gray-700 rounded-2xl font-bold text-lg hover:bg-gray-50 transition-all flex items-center justify-center space-x-3"
              >
                <img src="https://www.google.com/favicon.ico" className="w-6 h-6" />
                <span>Continuer avec Google</span>
              </button>
              <p className="text-center text-sm text-gray-500">
                Connectez-vous rapidement avec votre compte Google.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

const LoginPage = ({ onEmailLogin, onGoogleLogin, user }: { onEmailLogin: (email: string, pass: string) => void, onGoogleLogin: () => void, user: UserProfile | null }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isEmailLogin, setIsEmailLogin] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, navigate]);

  return (
    <div className="pt-32 pb-20 px-4 min-h-screen bg-gray-50 flex items-center justify-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-xl border border-pink-100 p-10"
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-gray-900 mb-2">Connexion</h2>
          <p className="text-gray-500">Accédez à votre espace FESMODA</p>
        </div>

        <div className="flex p-1 bg-gray-100 rounded-2xl mb-8">
          <button 
            onClick={() => setIsEmailLogin(true)}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${isEmailLogin ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Email
          </button>
          <button 
            onClick={() => setIsEmailLogin(false)}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${!isEmailLogin ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Google
          </button>
        </div>

        {isEmailLogin ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Identifiant ou e-mail</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Identifiant ou e-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Mot de passe</label>
              <div className="relative">
                <X className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  type="password" 
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                />
              </div>
            </div>
            <button 
              onClick={() => onEmailLogin(email, password)}
              className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold text-lg hover:bg-pink-700 transition-all shadow-lg shadow-pink-200 mt-4"
            >
              Se connecter
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <button 
              onClick={onGoogleLogin}
              className="w-full py-4 bg-white border-2 border-gray-100 text-gray-700 rounded-2xl font-bold text-lg hover:bg-gray-50 transition-all flex items-center justify-center space-x-3"
            >
              <img src="https://www.google.com/favicon.ico" className="w-6 h-6" />
              <span>Continuer avec Google</span>
            </button>
            <p className="text-center text-sm text-gray-500">
              Connectez-vous rapidement avec votre compte Google.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
};

const DEFAULT_SETTINGS: Settings = {
  fedaPayPublicKey: 'pk_live_-9ClDkHInRpkErYZyJn9tclV',
  fedaPaySecretKey: 'sk_live_7o_39f91q0oN5szZf5tHVDn7',
  fedaPayEnvironment: 'live',
  votePrice: 100,
  voteGoal: 2000,
  isVotingEnabled: true,
  candidateCategories: ['Mannequinat', 'Design & Stylisme', 'Haute Couture', 'Accessoires & Bijoux', 'Modèle Photo'],
  topRankCount: 3,
  showEligibilityBadge: true
};

const DEFAULT_CANDIDATES: Candidate[] = [
  {
    id: 'cand-1',
    name: 'Amina Sossou',
    category: 'Mannequinat',
    email: 'amina@fesmoda.online',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800',
    bio: 'Ambassadrice FESMODA 2026 et passionnée de haute couture africaine.',
    voteCount: 125,
    isEligible: true,
    status: 'active',
    createdAt: new Date().toISOString(),
    voteGoal: 2000,
    isVotingActive: true,
  },
  {
    id: 'cand-2',
    name: 'Marc Houessou',
    category: 'Design & Stylisme',
    email: 'marc@fesmoda.online',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=800',
    bio: 'Créateur de mode contemporaine fusionnant traditions et modernité.',
    voteCount: 98,
    isEligible: true,
    status: 'active',
    createdAt: new Date().toISOString(),
    voteGoal: 2000,
    isVotingActive: true,
  },
  {
    id: 'cand-3',
    name: 'Sonia Lawson',
    category: 'Haute Couture',
    email: 'sonia@fesmoda.online',
    photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=800',
    bio: 'Styliste innovante mettant en valeur les textiles traditionnels béninois.',
    voteCount: 180,
    isEligible: true,
    status: 'active',
    createdAt: new Date().toISOString(),
    voteGoal: 2000,
    isVotingActive: true,
  }
];

export default function App() {
  useEffect(() => {
    seedDatabase();
    
    // Test connection
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'settings', 'global'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.warn("Connexion réseau hors-ligne. Utilisation des données locales.");
        }
      }
    };
    testConnection();
  }, []);

  const [user, setUser] = useState<UserProfile | null>(null);
  
  const [candidates, setCandidates] = useState<Candidate[]>(() => {
    try {
      const saved = localStorage.getItem('fesmoda_candidates');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn("Failed to parse cached candidates", e);
    }
    return DEFAULT_CANDIDATES;
  });

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [partnerRequests, setPartnerRequests] = useState<PartnerRequest[]>([]);
  
  const [settings, setSettings] = useState<Settings | null>(() => {
    try {
      const saved = localStorage.getItem('fesmoda_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to parse cached settings", e);
    }
    return DEFAULT_SETTINGS;
  });

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Helper to create notifications
  const createNotification = async (userId: string, title: string, message: string, type: 'vote' | 'status' | 'system') => {
    try {
      const newNotif: AppNotification = {
        id: Math.random().toString(36).substr(2, 9),
        userId,
        title,
        message,
        type,
        read: false,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'notifications', newNotif.id), newNotif);
    } catch (error) {
      console.warn("Notification creation notice:", error);
    }
  };

  useEffect(() => {
    // Auth Listener
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            const profile = userDoc.data() as UserProfile;
            // Ensure admin role for the specific email
            if (isAdminEmail(firebaseUser.email) && profile.role !== 'admin') {
              const updatedProfile = { ...profile, role: 'admin' as const };
              await setDoc(doc(db, 'users', firebaseUser.uid), updatedProfile);
              setUser(updatedProfile);
            } else {
              setUser(profile);
            }
          } else {
            // Create default user profile
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              role: isAdminEmail(firebaseUser.email) ? 'admin' : 'candidate',
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
            setUser(newProfile);
          }
        } catch (error) {
          console.warn("User profile sync notice:", error);
          // Fallback user state so app remains functional even if database offline/quota exceeded
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            role: isAdminEmail(firebaseUser.email) ? 'admin' : 'candidate'
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    // Candidates Listener - load all candidate documents without filtering missing voteCount
    const unsubscribeCandidates = onSnapshot(collection(db, 'candidates'), (snapshot) => {
      const list = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || 'Candidat',
          category: data.category || 'Général',
          email: data.email || '',
          photoUrl: data.photoUrl || '',
          bio: data.bio || '',
          voteCount: typeof data.voteCount === 'number' ? data.voteCount : 0,
          isEligible: data.isEligible ?? false,
          status: data.status || 'active',
          voteGoal: data.voteGoal || 2000,
          isVotingActive: data.isVotingActive !== false,
          ...data
        } as Candidate;
      });
      // Sort client-side by voteCount descending, then name ascending
      list.sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0));
      setCandidates(list);
      try { localStorage.setItem('fesmoda_candidates', JSON.stringify(list)); } catch (e) {}
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'candidates');
    });

    // Settings Listener
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) {
        const data = doc.data() as Settings;
        setSettings(data);
        try { localStorage.setItem('fesmoda_settings', JSON.stringify(data)); } catch (e) {}
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/global');
    });

    // Blogs Listener
    const unsubscribeBlogs = onSnapshot(query(collection(db, 'blogs'), orderBy('createdAt', 'desc')), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Blog));
      setBlogs(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'blogs');
    });

    // Prizes Listener
    const unsubscribePrizes = onSnapshot(query(collection(db, 'prizes'), orderBy('order', 'asc')), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Prize));
      setPrizes(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'prizes');
    });

    // Partners Listener
    const unsubscribePartners = onSnapshot(query(collection(db, 'partners'), orderBy('createdAt', 'desc')), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Partner));
      setPartners(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'partners');
    });

    return () => {
      unsubscribeAuth();
      unsubscribeCandidates();
      unsubscribeSettings();
      unsubscribeBlogs();
      unsubscribePrizes();
      unsubscribePartners();
    };
  }, []);

  // Notifications Listener
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppNotification));
      setNotifications(list);
    }, (error) => {
      // Don't crash if notifications fail, log notice
      console.warn("Notifications listener notice:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // Admin-only listeners (contacts, partnerRequests)
  useEffect(() => {
    if (!user || user.role !== 'admin') {
      setContacts([]);
      setPartnerRequests([]);
      return;
    }

    const unsubscribeContacts = onSnapshot(
      query(collection(db, 'contacts'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContactMessage));
        setContacts(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'contacts');
      }
    );

    const unsubscribePartnerRequests = onSnapshot(
      query(collection(db, 'partnerRequests'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PartnerRequest));
        setPartnerRequests(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'partnerRequests');
      }
    );

    return () => {
      unsubscribeContacts();
      unsubscribePartnerRequests();
    };
  }, [user]);

  const handleLogin = () => {
    setShowLoginModal(true);
  };

  const handleEmailLogin = async (email: string, pass: string) => {
    let targetEmail = email.trim().toLowerCase();
    if (targetEmail === 'fesmodaadmin' || targetEmail === 'adminfesmoda') {
      targetEmail = 'fesmodaadmin@fesmoda.com';
    } else if (!targetEmail.includes('@')) {
      targetEmail = `${targetEmail}@fesmoda.com`;
    }
    const targetPass = pass.trim();
    try {
      await signInWithEmailAndPassword(auth, targetEmail, targetPass);
      setShowLoginModal(false);
    } catch (error: any) {
      console.error("Login Error:", error.code, error.message);
      
      const isDefaultAdmin = (targetEmail === 'fesmodaadmin@fesmoda.com' && (targetPass === 'Fesmod1212@' || targetPass === 'Fesmoda1212@')) || 
                             (targetEmail === 'adminfesmoda@fesmoda.com' && (targetPass === 'Fesmod1212@' || targetPass === 'Fesmoda1212@')) || 
                             ((targetEmail === 'contact@fesmoda.online' || targetEmail === 'contact@fesmoda.com') && targetPass === 'Admin1fesmoda');
      
      if (isDefaultAdmin && (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential')) {
        // Attempt to auto-create the default admin if it doesn't exist
        try {
          await createUserWithEmailAndPassword(auth, targetEmail, targetPass);
          setShowLoginModal(false);
          return;
        } catch (createError: any) {
          if (createError.code === 'auth/email-already-in-use') {
            alert("Le compte admin existe déjà mais le mot de passe est incorrect ou la méthode de connexion diffère.");
          } else if (createError.code === 'auth/operation-not-allowed') {
            alert("La création de compte par email n'est pas activée dans votre console Firebase (Authentification > Sign-in method).");
          } else {
            alert(`Erreur lors de la création de l'admin: ${createError.message}`);
          }
          return;
        }
      }

      let errorMessage = `Identifiants incorrects ou erreur de connexion (Code: ${error.code}).`;
      if (error.code === 'auth/operation-not-allowed') {
        errorMessage = "La connexion par email n'est pas activée dans la console Firebase.";
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = "L'adresse email n'est pas valide.";
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = "Ce compte a été désactivé.";
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = "Trop de tentatives infructueuses. Veuillez réessayer plus tard.";
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = "Les identifiants ne sont pas valides (auth/invalid-credential).";
      }
      
      alert(errorMessage);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      setShowLoginModal(false);
    } catch (error) {
      console.error("Google login failed", error);
    }
  };

  const handleVoteSuccess = async (candidateId: string, amount: number) => {
    // Find the candidate's user profile to send notification
    const q = query(collection(db, 'users'), where('candidateId', '==', candidateId));
    const userSnapshot = await getDocs(q);
    
    if (!userSnapshot.empty) {
      const candidateUser = userSnapshot.docs[0].data() as UserProfile;
      await createNotification(
        candidateUser.uid,
        "Nouveau Vote !",
        `Vous avez reçu ${amount} nouveau(x) vote(s). Félicitations !`,
        'vote'
      );
    }

    // Also notify admins
    const adminQ = query(collection(db, 'users'), where('role', '==', 'admin'));
    const adminSnapshot = await getDocs(adminQ);
    adminSnapshot.forEach(async (adminDoc) => {
      await createNotification(
        adminDoc.id,
        "Nouveau Vote Enregistré",
        `Un vote de ${amount} a été enregistré pour un candidat.`,
        'vote'
      );
    });
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-pink-50">
        <motion.div
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="w-12 h-12 border-4 border-pink-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <Router>
      <ScrollToTop />
      <ErrorBoundary>
        <div className="min-h-screen bg-white font-sans selection:bg-pink-100 selection:text-pink-600">
          <Navbar user={user} onLogin={handleLogin} notifications={notifications} />
          
          <AnimatePresence>
            {showLoginModal && (
              <LoginModal 
                onClose={() => setShowLoginModal(false)} 
                onEmailLogin={handleEmailLogin}
                onGoogleLogin={handleGoogleLogin}
              />
            )}
          </AnimatePresence>
          
          <main>
            <Routes>
              <Route path="/" element={<Home blogs={blogs} prizes={prizes} partners={partners} />} />
              <Route path="/actualites" element={<BlogsPage blogs={blogs} />} />
              <Route path="/blog/:id" element={<BlogPostPage blogs={blogs} />} />
              <Route path="/login" element={<LoginPage onEmailLogin={handleEmailLogin} onGoogleLogin={handleGoogleLogin} user={user} />} />
              <Route path="/candidates" element={<Candidates candidates={candidates} settings={settings} />} />
              <Route path="/candidats" element={<Candidates candidates={candidates} settings={settings} />} />
              <Route path="/candidate/:id" element={<CandidateProfile candidates={candidates} settings={settings} />} />
              <Route path="/stats" element={<StatsPage candidates={candidates} settings={settings} />} />
              <Route path="/about" element={<div className="pt-32 px-4 max-w-3xl mx-auto"><h1 className="text-4xl font-bold mb-8">Qui sommes-nous?</h1><p className="text-lg text-gray-600 leading-relaxed">FESMODA est un événement annuel dédié à la promotion de la mode et de l'art. Notre mission est de fournir une plateforme aux créateurs émergents pour briller et se connecter avec un public passionné.</p></div>} />
              <Route path="/partners" element={<PartnersPage partners={partners} />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/confidentialite" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/conditions" element={<TermsPage />} />
              
              {/* Admin & Dashboard routes would go here */}
              <Route path="/admin" element={<AdminDashboard user={user} candidates={candidates} settings={settings} createNotification={createNotification} blogs={blogs} prizes={prizes} partners={partners} contacts={contacts} partnerRequests={partnerRequests} />} />
              <Route path="/dashboard" element={<CandidateDashboard user={user} candidates={candidates} />} />
              <Route path="/profile" element={<ProfileSettings user={user} />} />
              <Route path="/vote/:id" element={<VotePage candidates={candidates} settings={settings} onVoteSuccess={handleVoteSuccess} />} />
            </Routes>
          </main>

          <footer className="bg-gray-900 text-white py-20 mt-20">
            <div className="max-w-7xl mx-auto px-4">
              <div className="grid md:grid-cols-4 gap-12 mb-16">
                <div className="col-span-2">
                  <h2 className="text-2xl font-bold mb-6 bg-gradient-to-r from-pink-500 to-rose-400 bg-clip-text text-transparent inline-block">FESMODA</h2>
                  <p className="text-gray-400 max-w-md leading-relaxed">
                    La plus grande célébration de la mode et de l'art. Notre mission est de propulser les talents émergents sur la scène internationale.
                  </p>
                </div>
                <div>
                  <h3 className="font-bold mb-6 uppercase text-xs tracking-widest text-pink-500">Navigation</h3>
                  <ul className="space-y-4 text-gray-400 text-sm">
                    <li><Link to="/" className="hover:text-white transition-colors">Accueil</Link></li>
                    <li><Link to="/candidates" className="hover:text-white transition-colors">Candidats</Link></li>
                    <li><Link to="/about" className="hover:text-white transition-colors">À propos</Link></li>
                    <li><Link to="/partners" className="hover:text-white transition-colors">Partenaires</Link></li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold mb-6 uppercase text-xs tracking-widest text-pink-500">Contact</h3>
                  <ul className="space-y-4 text-gray-400 text-sm">
                    <li className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-pink-500" />
                      <a href="mailto:contact@fesmoda.online" className="hover:text-white transition-colors">contact@fesmoda.online</a>
                    </li>
                    <li className="flex items-center space-x-2">
                      <Phone className="w-4 h-4" />
                      <span>+229 01 47 37 93 95</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <Info className="w-4 h-4" />
                      <span>Abomey-Calavi, Bénin</span>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4 text-gray-500 text-xs">
                <p>© 2026 FESMODA. Tous droits réservés.</p>
                <div className="flex space-x-6">
                  <Link to="/confidentialite" className="hover:text-white transition-colors">Confidentialité</Link>
                  <Link to="/conditions" className="hover:text-white transition-colors">Conditions</Link>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </ErrorBoundary>
    </Router>
  );
}

// --- Additional Components for Dashboards ---

const AdminDashboard = ({ user, candidates, settings, createNotification, blogs, prizes, partners, contacts = [], partnerRequests = [] }: { 
  user: UserProfile | null, 
  candidates: Candidate[], 
  settings: Settings | null, 
  createNotification: (userId: string, title: string, message: string, type: 'vote' | 'status' | 'system') => Promise<void>,
  blogs: Blog[],
  prizes: Prize[],
  partners: Partner[],
  contacts?: ContactMessage[],
  partnerRequests?: PartnerRequest[]
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'withdrawals' | 'votes' | 'candidates' | 'blogs' | 'prizes' | 'partners' | 'messages' | 'requests'>('general');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [fedaPayPublicKey, setFedaPayPublicKey] = useState(settings?.fedaPayPublicKey || 'pk_live_-9ClDkHInRpkErYZyJn9tclV');
  const [fedaPaySecretKey, setFedaPaySecretKey] = useState(settings?.fedaPaySecretKey || 'sk_live_7o_39f91q0oN5szZf5tHVDn7');
  const [fedaPayEnvironment, setFedaPayEnvironment] = useState<'live' | 'sandbox'>(settings?.fedaPayEnvironment || 'live');
  const [votePrice, setVotePrice] = useState(settings?.votePrice || 100);
  const [isSaving, setIsSaving] = useState(false);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [voteFilter, setVoteFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [voteSearch, setVoteSearch] = useState('');

  // Withdrawals state
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<number | ''>('');
  const [withdrawMethod, setWithdrawMethod] = useState<'momo_mtn' | 'momo_moov' | 'momo_celtiis' | 'wave' | 'bank_transfer' | 'other'>('momo_mtn');
  const [withdrawPhone, setWithdrawPhone] = useState('');
  const [withdrawAccountName, setWithdrawAccountName] = useState('');
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState('');
  const [withdrawBankName, setWithdrawBankName] = useState('');
  const [withdrawNotes, setWithdrawNotes] = useState('');
  const [withdrawStatus, setWithdrawStatus] = useState<'completed' | 'pending'>('completed');
  const [isSubmittingWithdrawal, setIsSubmittingWithdrawal] = useState(false);
  const [withdrawalFilterStatus, setWithdrawalFilterStatus] = useState<'all' | 'completed' | 'pending' | 'cancelled'>('all');
  const [withdrawalSearch, setWithdrawalSearch] = useState('');
  const [isWithdrawalReportModalOpen, setIsWithdrawalReportModalOpen] = useState(false);
  const [selectedWithdrawalReceipt, setSelectedWithdrawalReceipt] = useState<Withdrawal | null>(null);

  const [globalVoteGoal, setGlobalVoteGoal] = useState<number>(settings?.voteGoal || 2000);

  // New Eligibility & Ranking Settings state
  const [showEligibilityBadge, setShowEligibilityBadge] = useState<boolean>(settings?.showEligibilityBadge ?? true);
  const [isGoalEligibilityEnabled, setIsGoalEligibilityEnabled] = useState<boolean>(settings?.isGoalEligibilityEnabled ?? true);
  const [useTopRankEligibility, setUseTopRankEligibility] = useState<boolean>(settings?.useTopRankEligibility ?? false);
  const [topRankCount, setTopRankCount] = useState<number>(settings?.topRankCount || 3);

  // Candidate Categories state
  const defaultCategories = ['Fashion', 'Art', 'Design'];
  const [candidateCategories, setCandidateCategories] = useState<string[]>(
    settings?.candidateCategories && settings.candidateCategories.length > 0
      ? settings.candidateCategories
      : defaultCategories
  );
  const [newCategoryInput, setNewCategoryInput] = useState<string>('');

  // Candidate form state
  const [candName, setCandName] = useState('');
  const [candCategory, setCandCategory] = useState<string>('Fashion');
  const [candEmail, setCandEmail] = useState('');
  const [candPhoto, setCandPhoto] = useState('');
  const [candVoteGoal, setCandVoteGoal] = useState<number>(settings?.voteGoal || 2000);
  const [candInitialVotes, setCandInitialVotes] = useState<number>(0);
  const [candInitialEligibility, setCandInitialEligibility] = useState<boolean>(false);

  // Candidate editing state
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<string>('Fashion');
  const [editEmail, setEditEmail] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editVoteCount, setEditVoteCount] = useState<number>(0);
  const [editVoteGoal, setEditVoteGoal] = useState<number>(2000);
  const [editIsEligible, setEditIsEligible] = useState<boolean>(false);
  const [editIsVotingActive, setEditIsVotingActive] = useState<boolean>(true);

  // Quick Attribution Modal state
  const [quickCandidateModal, setQuickCandidateModal] = useState<Candidate | null>(null);
  const [quickVotes, setQuickVotes] = useState<number>(0);
  const [quickGoal, setQuickGoal] = useState<number>(2000);
  const [quickEligible, setQuickEligible] = useState<boolean>(false);

  // Purge & Reset Demo Data state
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const [purgeTargets, setPurgeTargets] = useState({
    candidates: true,
    votes: true,
    blogs: true,
    prizes: true,
    partners: true,
    contacts: true,
    partnerRequests: true,
    withdrawals: true,
  });

  // Blog publishing form state
  const [blogTitle, setBlogTitle] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogImage, setBlogImage] = useState('');
  const [blogAuthor, setBlogAuthor] = useState('');

  // Blog editing state
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [editBlogTitle, setEditBlogTitle] = useState('');
  const [editBlogContent, setEditBlogContent] = useState('');
  const [editBlogImage, setEditBlogImage] = useState('');
  const [editBlogAuthor, setEditBlogAuthor] = useState('');

  // Prize form state
  const [prizeTitle, setPrizeTitle] = useState('');
  const [prizeDescription, setPrizeDescription] = useState('');
  const [prizeImage, setPrizeImage] = useState('');
  const [prizeOrder, setPrizeOrder] = useState<number>(0);

  // Prize edit state
  const [editingPrize, setEditingPrize] = useState<Prize | null>(null);
  const [editPrizeTitle, setEditPrizeTitle] = useState('');
  const [editPrizeDescription, setEditPrizeDescription] = useState('');
  const [editPrizeImage, setEditPrizeImage] = useState('');
  const [editPrizeOrder, setEditPrizeOrder] = useState<number>(0);

  // Partner form state
  const [partnerName, setPartnerName] = useState('');
  const [partnerLogo, setPartnerLogo] = useState('');
  const [partnerCategory, setPartnerCategory] = useState<'platinum' | 'gold' | 'silver' | 'media' | 'other'>('platinum');
  const [partnerWebsite, setPartnerWebsite] = useState('');

  // Partner edit state
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [editPartnerName, setEditPartnerName] = useState('');
  const [editPartnerLogo, setEditPartnerLogo] = useState('');
  const [editPartnerCategory, setEditPartnerCategory] = useState<'platinum' | 'gold' | 'silver' | 'media' | 'other'>('platinum');
  const [editPartnerWebsite, setEditPartnerWebsite] = useState('');

  const handleCandidatePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) {
        alert("L'image est trop grande (max 800KB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setCandPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditCandidatePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) {
        alert("L'image est trop grande (max 800KB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBlogImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1000000) {
        alert("L'image est trop grande (max 1MB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setBlogImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrizeImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1000000) {
        alert("L'image est trop grande (max 1MB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setPrizeImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleEditPrizeImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1000000) {
        alert("L'image est trop grande (max 1MB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setEditPrizeImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handlePartnerLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1000000) {
        alert("L'image est trop grande (max 1MB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setPartnerLogo(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleEditPartnerLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1000000) {
        alert("L'image est trop grande (max 1MB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setEditPartnerLogo(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleEditBlogImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1000000) {
        alert("L'image est trop grande (max 1MB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setEditBlogImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (settings) {
      setFedaPayPublicKey(settings.fedaPayPublicKey || 'pk_live_-9ClDkHInRpkErYZyJn9tclV');
      setFedaPaySecretKey(settings.fedaPaySecretKey || 'sk_live_7o_39f91q0oN5szZf5tHVDn7');
      setVotePrice(settings.votePrice || 100);
      setGlobalVoteGoal(settings.voteGoal || 2000);
      setShowEligibilityBadge(settings.showEligibilityBadge ?? true);
      setIsGoalEligibilityEnabled(settings.isGoalEligibilityEnabled ?? true);
      setUseTopRankEligibility(settings.useTopRankEligibility ?? false);
      setTopRankCount(settings.topRankCount || 3);
      if (settings.candidateCategories && settings.candidateCategories.length > 0) {
        setCandidateCategories(settings.candidateCategories);
      }
    }
  }, [settings]);

  useEffect(() => {
    if (user?.role !== 'admin') return;

    // Real-time votes listener
    const unsubscribeVotes = onSnapshot(
      query(collection(db, 'votes'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vote));
        setVotes(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'votes');
      }
    );

    // Real-time withdrawals listener
    const unsubscribeWithdrawals = onSnapshot(
      query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Withdrawal));
        setWithdrawals(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'withdrawals');
      }
    );

    return () => {
      unsubscribeVotes();
      unsubscribeWithdrawals();
    };
  }, [user]);

  if (user?.role !== 'admin') return <div className="pt-32 text-center">Accès refusé</div>;

  const getCandidateName = (candidateId: string) => {
    const c = candidates.find(cand => cand.id === candidateId);
    return c ? c.name : 'Candidat Inconnu';
  };

  const handleUpdateVoteStatus = async (vote: Vote, newStatus: 'completed' | 'cancelled') => {
    if (vote.paymentStatus === newStatus) return;

    const candName = getCandidateName(vote.candidateId);
    const actionText = newStatus === 'completed' 
      ? `Valider le paiement de ${vote.amount} vote(s) pour ${candName} ?\nLe nombre de votes du candidat sera augmenté de ${vote.amount}.`
      : `Annuler et invalider ce vote de ${vote.amount} vote(s) pour ${candName} ?\nLe nombre de votes du candidat sera diminué de ${vote.amount}.`;

    if (!confirm(actionText)) return;

    try {
      await updateDoc(doc(db, 'votes', vote.id), {
        paymentStatus: newStatus,
        validatedAt: newStatus === 'completed' ? new Date().toISOString() : undefined,
        failureReason: newStatus === 'cancelled' ? 'Annulé / Invalidé par l\'administrateur' : undefined
      });

      const candidateRef = doc(db, 'candidates', vote.candidateId);
      const candidateSnap = await getDoc(candidateRef);
      if (candidateSnap.exists()) {
        const candData = candidateSnap.data() as Candidate;
        const currentCount = candData.voteCount || 0;
        const targetGoal = candData.voteGoal || settings?.voteGoal || VOTE_GOAL;
        const delta = newStatus === 'completed' ? vote.amount : -vote.amount;
        const updatedCount = Math.max(0, currentCount + delta);
        await updateDoc(candidateRef, {
          voteCount: updatedCount,
          isEligible: updatedCount >= targetGoal
        });
      }

      alert(`Statut du vote mis à jour avec succès : ${newStatus === 'completed' ? 'Validé' : 'Annulé'}.`);
    } catch (error) {
      console.error("Erreur lors de la mise à jour du vote:", error);
      alert("Erreur lors de la modification du statut du vote.");
    }
  };

  const handleDeleteVoteRecord = async (voteId: string) => {
    if (!confirm("Voulez-vous supprimer cet enregistrement de vote de la base de données ?")) return;
    try {
      await deleteDoc(doc(db, 'votes', voteId));
    } catch (err) {
      console.error("Erreur suppression vote:", err);
      alert("Erreur lors de la suppression de l'enregistrement.");
    }
  };

  const handleVerifyFedaPayTransaction = async (vote: Vote) => {
    try {
      const res = await fetch('/api/fedapay-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: vote.fedaPayTransactionId || vote.transactionId,
          secretKey: fedaPaySecretKey,
          environment: fedaPayEnvironment
        })
      });
      const data = await res.json();
      if (data.verified && data.isValidated) {
        if (vote.paymentStatus !== 'completed') {
          await handleUpdateVoteStatus(vote, 'completed');
          alert(`Paiement FedaPay confirmé ! Le vote de ${vote.amount} vote(s) pour ${getCandidateName(vote.candidateId)} a été validé et crédité.`);
        } else {
          alert(`Statut FedaPay : [${(data.status || 'approved').toUpperCase()}]. Le vote est déjà validé.`);
        }
      } else {
        alert(`Résultat FedaPay : Statut [${(data.status || 'Non Trouvé').toUpperCase()}]. ${data.error || 'Paiement non encore confirmé par FedaPay.'}`);
      }
    } catch (err: any) {
      console.error("Erreur vérification FedaPay:", err);
      alert(`Erreur de connexion au service FedaPay: ${err.message}`);
    }
  };

  const filteredVotes = votes.filter(v => {
    const candName = getCandidateName(v.candidateId).toLowerCase();
    const matchSearch = 
      candName.includes(voteSearch.toLowerCase()) ||
      (v.voterEmail && v.voterEmail.toLowerCase().includes(voteSearch.toLowerCase())) ||
      (v.voterName && v.voterName.toLowerCase().includes(voteSearch.toLowerCase())) ||
      (v.transactionId && v.transactionId.toLowerCase().includes(voteSearch.toLowerCase()));

    if (!matchSearch) return false;

    if (voteFilter === 'completed') return v.paymentStatus === 'completed';
    if (voteFilter === 'cancelled') return v.paymentStatus === 'cancelled' || v.paymentStatus === 'failed';
    return true;
  });

  // Financial calculations
  const totalVotesCount = candidates.reduce((acc, curr) => acc + curr.voteCount, 0);
  const pricePerVote = settings?.votePrice || 100;
  const totalRevenue = totalVotesCount * pricePerVote;
  const totalWithdrawn = withdrawals
    .filter(w => w.status === 'completed' || w.status === 'pending')
    .reduce((sum, w) => sum + w.amount, 0);
  const availableBalance = Math.max(0, totalRevenue - totalWithdrawn);

  // Filtered withdrawals
  const filteredWithdrawals = withdrawals.filter(w => {
    const search = withdrawalSearch.toLowerCase().trim();
    const matchesSearch = !search ||
      w.accountName.toLowerCase().includes(search) ||
      (w.phoneNumber && w.phoneNumber.toLowerCase().includes(search)) ||
      (w.accountNumber && w.accountNumber.toLowerCase().includes(search)) ||
      (w.bankName && w.bankName.toLowerCase().includes(search)) ||
      (w.notes && w.notes.toLowerCase().includes(search)) ||
      (w.id && w.id.toLowerCase().includes(search));

    if (!matchesSearch) return false;

    if (withdrawalFilterStatus === 'completed') return w.status === 'completed';
    if (withdrawalFilterStatus === 'pending') return w.status === 'pending';
    if (withdrawalFilterStatus === 'cancelled') return w.status === 'cancelled';
    return true;
  });

  const handleCreateWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0) {
      alert("Veuillez entrer un montant valide supérieur à 0 FCFA.");
      return;
    }
    if (amt > availableBalance) {
      alert(`Le montant demandé (${amt.toLocaleString()} FCFA) dépasse le solde disponible (${availableBalance.toLocaleString()} FCFA).`);
      return;
    }
    if (!withdrawAccountName.trim()) {
      alert("Veuillez entrer le nom du titulaire du compte de réception.");
      return;
    }
    if ((withdrawMethod === 'momo_mtn' || withdrawMethod === 'momo_moov' || withdrawMethod === 'momo_celtiis' || withdrawMethod === 'wave') && !withdrawPhone.trim()) {
      alert("Veuillez fournir le numéro de téléphone pour le transfert Mobile Money.");
      return;
    }

    setIsSubmittingWithdrawal(true);
    try {
      const newWithdrawal: Omit<Withdrawal, 'id'> = {
        amount: amt,
        paymentMethod: withdrawMethod,
        phoneNumber: withdrawPhone.trim() || undefined,
        accountName: withdrawAccountName.trim(),
        accountNumber: withdrawAccountNumber.trim() || undefined,
        bankName: withdrawBankName.trim() || undefined,
        status: withdrawStatus,
        notes: withdrawNotes.trim() || undefined,
        createdAt: new Date().toISOString(),
        createdBy: user?.email || 'admin'
      };

      await addDoc(collection(db, 'withdrawals'), newWithdrawal);

      setWithdrawAmount('');
      setWithdrawPhone('');
      setWithdrawAccountName('');
      setWithdrawAccountNumber('');
      setWithdrawBankName('');
      setWithdrawNotes('');
      setWithdrawStatus('completed');
      setIsWithdrawModalOpen(false);
      alert(`Opération de retrait de ${amt.toLocaleString()} FCFA enregistrée avec succès !`);
    } catch (error) {
      console.error("Error creating withdrawal:", error);
      alert("Une erreur est survenue lors du retrait. Veuillez réessayer.");
    } finally {
      setIsSubmittingWithdrawal(false);
    }
  };

  const handleUpdateWithdrawalStatus = async (withdrawalId: string, newStatus: 'completed' | 'pending' | 'cancelled') => {
    const w = withdrawals.find(item => item.id === withdrawalId);
    if (!w) return;

    const statusLabels: Record<string, string> = {
      completed: 'Complété / Exécuté',
      pending: 'En Attente',
      cancelled: 'Annulé'
    };

    if (!confirm(`Changer le statut du retrait de ${w.amount.toLocaleString()} FCFA vers "${statusLabels[newStatus]}" ?`)) return;

    try {
      await updateDoc(doc(db, 'withdrawals', withdrawalId), {
        status: newStatus,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.email || 'admin'
      });
      alert(`Statut du retrait mis à jour vers "${statusLabels[newStatus]}".`);
    } catch (error) {
      console.error("Erreur lors de la mise à jour du statut du retrait:", error);
      alert("Erreur lors de la mise à jour du statut.");
    }
  };

  const exportWithdrawalsCSV = () => {
    if (withdrawals.length === 0) {
      alert("Aucun retrait à exporter.");
      return;
    }

    const headers = ["ID Retrait", "Date", "Methode de Paiement", "Titulaire du Compte", "Numero / IBAN", "Banque", "Montant (FCFA)", "Statut", "Remarques", "Initie Par"];
    
    const rows = filteredWithdrawals.map(w => {
      const dateStr = new Date(w.createdAt).toLocaleString('fr-FR');
      let methodLabel: string = w.paymentMethod;
      if (w.paymentMethod === 'momo_mtn') methodLabel = 'MTN Mobile Money';
      else if (w.paymentMethod === 'momo_moov') methodLabel = 'Moov Money';
      else if (w.paymentMethod === 'momo_celtiis') methodLabel = 'Celtiis Cash';
      else if (w.paymentMethod === 'wave') methodLabel = 'Wave';
      else if (w.paymentMethod === 'bank_transfer') methodLabel = 'Virement Bancaire';

      let statusLabel = 'Complété';
      if (w.status === 'pending') statusLabel = 'En Attente';
      if (w.status === 'cancelled') statusLabel = 'Annulé';

      return [
        `"${w.id}"`,
        `"${dateStr}"`,
        `"${methodLabel}"`,
        `"${w.accountName.replace(/"/g, '""')}"`,
        `"${(w.phoneNumber || w.accountNumber || '').replace(/"/g, '""')}"`,
        `"${(w.bankName || '').replace(/"/g, '""')}"`,
        w.amount,
        `"${statusLabel}"`,
        `"${(w.notes || '').replace(/"/g, '""')}"`,
        `"${(w.createdBy || '').replace(/"/g, '""')}"`
      ].join(";");
    });

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `rapport_retraits_fesmoda_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteWithdrawal = async (withdrawalId: string) => {
    if (!confirm("Voulez-vous vraiment supprimer cet enregistrement de retrait ? Le solde sera réajusté.")) return;
    try {
      await deleteDoc(doc(db, 'withdrawals', withdrawalId));
    } catch (error) {
      console.error("Error deleting withdrawal:", error);
      alert("Erreur lors de la suppression de l'enregistrement.");
    }
  };

  const handleAddCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (candidateCategories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      alert("Cette catégorie existe déjà.");
      return;
    }
    const updated = [...candidateCategories, trimmed];
    setCandidateCategories(updated);
    setNewCategoryInput('');
  };

  const handleRemoveCategory = (catToRemove: string) => {
    if (candidateCategories.length <= 1) {
      alert("Vous devez conserver au moins une catégorie.");
      return;
    }
    const updated = candidateCategories.filter(c => c !== catToRemove);
    setCandidateCategories(updated);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        fedaPayPublicKey,
        fedaPaySecretKey,
        fedaPayEnvironment,
        votePrice: Number(votePrice),
        voteGoal: Number(globalVoteGoal),
        isVotingEnabled: true,
        showEligibilityBadge,
        isGoalEligibilityEnabled,
        useTopRankEligibility,
        topRankCount: Number(topRankCount),
        candidateCategories
      }, { merge: true });
      alert('Paramètres généraux, configuration FedaPay et règles d\'éligibilité sauvegardés avec succès !');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/global');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const candidatesRef = collection(db, 'candidates');
      const newCandidateRef = doc(candidatesRef);
      const newCandidateId = newCandidateRef.id;

      const votesNum = Math.max(0, Number(candInitialVotes) || 0);
      const goalNum = Math.max(1, Number(candVoteGoal) || globalVoteGoal || 2000);
      const isEligible = candInitialEligibility || votesNum >= goalNum;

      await setDoc(newCandidateRef, {
        name: candName,
        category: candCategory,
        email: candEmail,
        photoUrl: candPhoto || `https://picsum.photos/seed/${Date.now()}/600/800`,
        bio: 'Nouveau candidat FESMODA.',
        voteCount: votesNum,
        isEligible: isEligible,
        status: 'pending',
        voteGoal: goalNum,
        isVotingActive: true,
        createdAt: new Date().toISOString()
      });

      // Automatically assign the new candidate's ID to the 'candidateId' field of the 'users' document
      if (user?.uid && user.role === 'admin') {
        await setDoc(doc(db, 'users', user.uid), { 
          candidateId: newCandidateId 
        }, { merge: true });
      }

      setCandName('');
      setCandEmail('');
      setCandPhoto('');
      setCandVoteGoal(globalVoteGoal || 2000);
      setCandInitialVotes(0);
      setCandInitialEligibility(false);
      alert('Candidat ajouté avec succès !');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'candidates');
    }
  };

  const handleUpdateStatus = async (candidateId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'candidates', candidateId), { status: newStatus });
      
      // Find candidate user to notify
      const q = query(collection(db, 'users'), where('candidateId', '==', candidateId));
      const userSnapshot = await getDocs(q);
      if (!userSnapshot.empty) {
        const candidateUser = userSnapshot.docs[0].data() as UserProfile;
        await createNotification(
          candidateUser.uid,
          "Statut Mis à Jour",
          `Votre statut a été changé en : ${newStatus.toUpperCase()}`,
          'status'
        );
      }
      alert('Statut mis à jour !');
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const handleEditClick = (c: Candidate) => {
    setEditingCandidate(c);
    setEditName(c.name);
    setEditCategory(c.category);
    setEditEmail(c.email);
    setEditPhotoUrl(c.photoUrl);
    setEditBio(c.bio || '');
    setEditVoteCount(c.voteCount || 0);
    setEditVoteGoal(c.voteGoal || globalVoteGoal || 2000);
    setEditIsEligible(c.isEligible ?? ((c.voteCount || 0) >= (c.voteGoal || globalVoteGoal || 2000)));
    setEditIsVotingActive(c.isVotingActive !== false);
  };

  const handleSaveEditedCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCandidate) return;

    try {
      const votesNum = Math.max(0, Number(editVoteCount));
      const goalNum = Math.max(1, Number(editVoteGoal));

      await updateDoc(doc(db, 'candidates', editingCandidate.id), {
        name: editName,
        category: editCategory,
        email: editEmail,
        photoUrl: editPhotoUrl,
        bio: editBio,
        voteCount: votesNum,
        voteGoal: goalNum,
        isVotingActive: editIsVotingActive,
        isEligible: editIsEligible
      });
      alert('Candidat et attribution des votes mis à jour avec succès !');
      setEditingCandidate(null);
    } catch (error) {
      console.error("Error updating candidate:", error);
      alert('Erreur lors de la modification.');
    }
  };

  const handleOpenQuickModal = (c: Candidate) => {
    setQuickCandidateModal(c);
    setQuickVotes(c.voteCount || 0);
    setQuickGoal(c.voteGoal || globalVoteGoal || 2000);
    setQuickEligible(c.isEligible ?? ((c.voteCount || 0) >= (c.voteGoal || globalVoteGoal || 2000)));
  };

  const handleSaveQuickAttribution = async () => {
    if (!quickCandidateModal) return;
    try {
      const votesNum = Math.max(0, Number(quickVotes));
      const goalNum = Math.max(1, Number(quickGoal));

      await updateDoc(doc(db, 'candidates', quickCandidateModal.id), {
        voteCount: votesNum,
        voteGoal: goalNum,
        isEligible: quickEligible
      });
      alert(`Attribution effectuée pour ${quickCandidateModal.name} :\n- Votes : ${votesNum}\n- Objectif : ${goalNum}\n- Éligible : ${quickEligible ? 'OUI (Prix d\'Or)' : 'NON'}`);
      setQuickCandidateModal(null);
    } catch (error) {
      console.error("Error updating quick attribution:", error);
      alert("Erreur lors de l'attribution manuelle.");
    }
  };

  const handleDeleteCandidate = async (candidateId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce candidat ?")) return;
    try {
      await deleteDoc(doc(db, 'candidates', candidateId));
      alert('Candidat supprimé !');
    } catch (error) {
      console.error("Error deleting candidate:", error);
    }
  };

  const handleAddBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const blogId = Math.random().toString(36).substr(2, 9);
      const newBlog: Blog = {
        id: blogId,
        title: blogTitle,
        content: blogContent,
        image: blogImage || `https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=800&q=80`,
        author: blogAuthor || 'FESMODA Officiel',
        date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'blogs', blogId), newBlog);
      setBlogTitle('');
      setBlogContent('');
      setBlogImage('');
      setBlogAuthor('');
      alert('Actualité publiée avec succès !');
    } catch (error) {
      console.error("Error writing blog post:", error);
      alert('Erreur lors de la publication.');
    }
  };

  const handleDeleteBlog = async (id: string) => {
    if (!confirm('Voulez-vous supprimer cette publication ?')) return;
    try {
      await deleteDoc(doc(db, 'blogs', id));
      alert('Publication supprimée !');
    } catch (error) {
      console.error("Error deleting blog post:", error);
    }
  };

  // Blog Editing handlers
  const handleEditBlogClick = (b: Blog) => {
    setEditingBlog(b);
    setEditBlogTitle(b.title);
    setEditBlogContent(b.content);
    setEditBlogImage(b.image);
    setEditBlogAuthor(b.author || 'FESMODA Officiel');
  };

  const handleSaveEditedBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog) return;
    try {
      await updateDoc(doc(db, 'blogs', editingBlog.id), {
        title: editBlogTitle,
        content: editBlogContent,
        image: editBlogImage,
        author: editBlogAuthor
      });
      setEditingBlog(null);
      alert('Publication mise à jour avec succès !');
    } catch (error) {
      console.error("Error updating blog post:", error);
      alert("Erreur de modification.");
    }
  };

  // Prizes CRUD handlers
  const handleAddPrize = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const prizeId = Math.random().toString(36).substr(2, 9);
      const newPrize: Prize = {
        id: prizeId,
        title: prizeTitle,
        description: prizeDescription,
        image: prizeImage || "https://images.unsplash.com/photo-1561406636-b8029a7a81cf?auto=format&fit=crop&w=800&q=80",
        order: Number(prizeOrder) || prizes.length + 1,
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'prizes', prizeId), newPrize);
      setPrizeTitle('');
      setPrizeDescription('');
      setPrizeImage('');
      setPrizeOrder(prizes.length + 2);
      alert('Prix ajouté avec succès !');
    } catch (error) {
      console.error("Error adding prize:", error);
      alert("Erreur lors de l'ajout du prix.");
    }
  };

  const handleEditPrizeClick = (p: Prize) => {
    setEditingPrize(p);
    setEditPrizeTitle(p.title);
    setEditPrizeDescription(p.description);
    setEditPrizeImage(p.image);
    setEditPrizeOrder(p.order || 0);
  };

  const handleSaveEditedPrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrize) return;
    try {
      await updateDoc(doc(db, 'prizes', editingPrize.id), {
        title: editPrizeTitle,
        description: editPrizeDescription,
        image: editPrizeImage,
        order: Number(editPrizeOrder)
      });
      setEditingPrize(null);
      alert('Prix mis à jour avec succès !');
    } catch (error) {
      console.error("Error saving prize:", error);
      alert("Erreur lors de la modification.");
    }
  };

  const handleDeletePrize = async (prizeId: string) => {
    if (!confirm("Voulez-vous supprimer ce prix ?")) return;
    try {
      await deleteDoc(doc(db, 'prizes', prizeId));
      alert('Prix supprimé !');
    } catch (error) {
      console.error("Error deleting prize:", error);
    }
  };

  // Partners CRUD handlers
  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const partnerId = Math.random().toString(36).substr(2, 9);
      const newPartner: Partner = {
        id: partnerId,
        name: partnerName,
        logo: partnerLogo || "https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=800&q=80",
        category: partnerCategory,
        websiteUrl: partnerWebsite || "",
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'partners', partnerId), newPartner);
      setPartnerName('');
      setPartnerLogo('');
      setPartnerCategory('platinum');
      setPartnerWebsite('');
      alert('Partenaire ajouté avec succès !');
    } catch (error) {
      console.error("Error adding partner:", error);
      alert("Erreur lors de l'ajout.");
    }
  };

  const handleEditPartnerClick = (p: Partner) => {
    setEditingPartner(p);
    setEditPartnerName(p.name);
    setEditPartnerLogo(p.logo || '');
    setEditPartnerCategory(p.category || 'platinum');
    setEditPartnerWebsite(p.websiteUrl || '');
  };

  const handleSaveEditedPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartner) return;
    try {
      await updateDoc(doc(db, 'partners', editingPartner.id), {
        name: editPartnerName,
        logo: editPartnerLogo,
        category: editPartnerCategory,
        websiteUrl: editPartnerWebsite
      });
      setEditingPartner(null);
      alert('Partenaire mis à jour avec succès !');
    } catch (error) {
      console.error("Error updating partner:", error);
      alert("Erreur de modification.");
    }
  };

  const handleDeletePartner = async (partnerId: string) => {
    if (!confirm("Voulez-vous supprimer ce partenaire ?")) return;
    try {
      await deleteDoc(doc(db, 'partners', partnerId));
      alert('Partenaire supprimé !');
    } catch (error) {
      console.error("Error deleting partner:", error);
    }
  };

  const handleMarkMessageAsRead = async (messageId: string, read: boolean) => {
    try {
      await updateDoc(doc(db, 'contacts', messageId), { read });
    } catch (error) {
      console.error("Error updating message read status:", error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm("Voulez-vous vraiment supprimer ce message ?")) return;
    try {
      await deleteDoc(doc(db, 'contacts', messageId));
    } catch (error) {
      console.error("Error deleting message:", error);
    }
  };

  const handleMarkRequestStatus = async (requestId: string, status: 'approved' | 'declined', requestData: PartnerRequest) => {
    try {
      await updateDoc(doc(db, 'partnerRequests', requestId), { status });
      if (status === 'approved') {
        const existingPartner = partners.find(p => p.name.toLowerCase() === requestData.companyName.toLowerCase());
        if (!existingPartner) {
          const newPartnerId = doc(collection(db, 'partners')).id;
          await setDoc(doc(db, 'partners', newPartnerId), {
            id: newPartnerId,
            name: requestData.companyName,
            category: requestData.category === 'other' ? 'silver' : requestData.category,
            logo: '', 
            websiteUrl: '',
            createdAt: new Date().toISOString()
          });
          alert("La demande de partenariat a été approuvée ! L'entreprise a été automatiquement ajoutée à votre liste de partenaires officiels.");
        } else {
          alert("La demande de partenariat a été approuvée ! L'entreprise figure déjà dans la liste des partenaires.");
        }
      } else {
        alert("La demande de partenariat a été refusée.");
      }
    } catch (error) {
      console.error("Error updating partner request status:", error);
      alert("Une erreur est survenue lors de la mise à jour de la demande.");
    }
  };

  const handleDeletePartnerRequest = async (requestId: string) => {
    if (!confirm("Voulez-vous vraiment supprimer cette demande de partenariat de l'historique ?")) return;
    try {
      await deleteDoc(doc(db, 'partnerRequests', requestId));
    } catch (error) {
      console.error("Error deleting partner request:", error);
    }
  };

  // Purge & Reset Demo Data Handler
  const handlePurgeSelectedData = async (selectAll: boolean = false) => {
    const confirmed = confirm(
      selectAll 
        ? "⚠️ ATTENTION : Vous allez supprimer TOUTES les données démo du site (Candidats, Votes, Publications, Prix, Partenaires, Messages, Retraits).\n\nCette action est irréversible. Voulez-vous continuer ?"
        : "⚠️ ATTENTION : Voulez-vous supprimer définitivement les catégories de données sélectionnées ?\n\nCette action est irréversible."
    );
    if (!confirmed) return;

    setIsPurging(true);
    try {
      const collectionsToPurge: string[] = [];
      if (selectAll || purgeTargets.candidates) collectionsToPurge.push('candidates');
      if (selectAll || purgeTargets.votes) collectionsToPurge.push('votes');
      if (selectAll || purgeTargets.blogs) collectionsToPurge.push('blogs');
      if (selectAll || purgeTargets.prizes) collectionsToPurge.push('prizes');
      if (selectAll || purgeTargets.partners) collectionsToPurge.push('partners');
      if (selectAll || purgeTargets.contacts) collectionsToPurge.push('contacts');
      if (selectAll || purgeTargets.partnerRequests) collectionsToPurge.push('partnerRequests');
      if (selectAll || purgeTargets.withdrawals) collectionsToPurge.push('withdrawals');

      let totalDeleted = 0;
      for (const colName of collectionsToPurge) {
        const snap = await getDocs(collection(db, colName));
        if (!snap.empty) {
          const docs = snap.docs;
          for (let i = 0; i < docs.length; i += 400) {
            const batch = writeBatch(db);
            const chunk = docs.slice(i, i + 400);
            chunk.forEach(d => batch.delete(d.ref));
            await batch.commit();
          }
          totalDeleted += docs.length;
        }
      }

      // If votes were purged but candidates were kept, reset vote counts to 0
      const isVotesPurged = selectAll || purgeTargets.votes;
      const isCandidatesPurged = selectAll || purgeTargets.candidates;
      if (isVotesPurged && !isCandidatesPurged) {
        const candSnap = await getDocs(collection(db, 'candidates'));
        for (const cd of candSnap.docs) {
          await updateDoc(doc(db, 'candidates', cd.id), {
            voteCount: 0,
            isEligible: false
          });
        }
      }

      // Immediately sync local state and cache
      if (isCandidatesPurged) {
        try { localStorage.setItem('fesmoda_candidates', JSON.stringify([])); } catch (e) {}
      }
      if (selectAll || purgeTargets.withdrawals) setWithdrawals([]);
      if (isVotesPurged) setVotes([]);

      alert(`Purge effectuée avec succès ! ${totalDeleted} élément(s) supprimé(s). Le site est propre et prêt pour une nouvelle utilisation.`);
      setIsPurgeModalOpen(false);
    } catch (error) {
      console.error("Error purging data:", error);
      alert("Une erreur est survenue lors de la suppression des données.");
    } finally {
      setIsPurging(false);
    }
  };

  const handleCleanDemoCandidates = async () => {
    if (!confirm("Voulez-vous supprimer définitivement les candidats démo de test de la base de données ?")) return;
    setIsPurging(true);
    try {
      const candidatesRef = collection(db, 'candidates');
      const demoEmails = ['amina@example.com', 'marc@example.com', 'sonia@example.com'];
      let count = 0;
      for (const demoEmail of demoEmails) {
        const q = query(candidatesRef, where('email', '==', demoEmail));
        const snap = await getDocs(q);
        for (const d of snap.docs) {
          await deleteDoc(doc(db, 'candidates', d.id));
          count++;
        }
      }
      alert(`Nettoyage réussi : ${count} candidat(s) démo supprimé(s). La plateforme ne contient désormais que vos candidats officiels.`);
    } catch (error) {
      console.error("Error cleaning demo candidates:", error);
      alert("Erreur lors du nettoyage des candidats démo.");
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <div className="pt-24 pb-16 px-2 sm:px-6 max-w-[1600px] mx-auto min-h-screen">
      {/* Outer Dashboard Card Wrapper */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[820px]">
        
        {/* Mobile Navbar Header */}
        <div className="md:hidden flex items-center justify-between p-4 bg-gray-900 text-white border-b border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-pink-600 flex items-center justify-center font-bold text-sm text-white shadow-md">
              ADM
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight">Panneau FESMODA</h2>
              <p className="text-[11px] text-gray-400">{user?.email}</p>
            </div>
          </div>
          <button 
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-2 rounded-xl bg-gray-800 text-pink-400 hover:bg-gray-700 transition-colors"
          >
            {isMobileSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Vertical Collapsible Sidebar */}
        <aside className={cn(
          "bg-gray-900 text-white transition-all duration-300 ease-in-out flex flex-col justify-between shrink-0 z-20",
          isSidebarCollapsed ? "md:w-20" : "md:w-72",
          isMobileSidebarOpen ? "block" : "hidden md:flex"
        )}>
          {/* Top Branding & Expand/Collapse Toggle Button */}
          <div className="p-4 md:p-6 border-b border-gray-800/80 flex items-center justify-between">
            {!isSidebarCollapsed && (
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-600 to-amber-500 flex items-center justify-center text-white font-black shadow-lg shrink-0">
                  F
                </div>
                <div className="truncate">
                  <h2 className="text-base font-black tracking-wider uppercase text-white truncate">FESMODA</h2>
                  <span className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-400 border border-pink-500/30">
                    Dashboard Admin
                  </span>
                </div>
              </div>
            )}
            {isSidebarCollapsed && (
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-600 to-amber-500 flex items-center justify-center text-white font-black shadow-lg mx-auto">
                F
              </div>
            )}
            
            {/* Collapse/Expand Toggle Button (Desktop Only) */}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="hidden md:flex p-2 rounded-xl bg-gray-800/80 text-gray-400 hover:text-white hover:bg-pink-600 transition-all shadow-sm"
              title={isSidebarCollapsed ? "Afficher le menu complet" : "Réduire le menu"}
            >
              {isSidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
            </button>
          </div>

          {/* Vertical Menu Navigation Items */}
          <nav className="p-3 space-y-2 flex-1 overflow-y-auto">
            {[
              { id: 'general', label: 'Vue d\'ensemble', icon: LayoutDashboard },
              { id: 'withdrawals', label: 'Retraits & Revenus', icon: Wallet, badge: `${availableBalance.toLocaleString()} F` },
              { id: 'votes', label: 'Suivi Paiements & Votes', icon: CheckCircle2, badge: votes.length > 0 ? votes.length : undefined },
              { id: 'candidates', label: 'Gestion Candidats', icon: Users, badge: candidates.length },
              { id: 'blogs', label: 'Actualités & Blogs', icon: BookOpen },
              { id: 'prizes', label: 'Prix & Récompenses', icon: Award },
              { id: 'partners', label: 'Nos Partenaires', icon: Handshake },
              { 
                id: 'messages', 
                label: 'Messages Reçus', 
                icon: MessageSquare, 
                badge: contacts.filter(c => !c.read).length > 0 ? contacts.filter(c => !c.read).length : undefined 
              },
              { 
                id: 'requests', 
                label: 'Demandes Partenaires', 
                icon: Handshake, 
                badge: partnerRequests.filter(r => r.status === 'pending').length > 0 ? partnerRequests.filter(r => r.status === 'pending').length : undefined 
              },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center transition-all duration-200 rounded-2xl font-bold text-sm group relative",
                    isSidebarCollapsed ? "justify-center p-3.5" : "px-4 py-3 justify-between",
                    isActive 
                      ? "bg-pink-600 text-white shadow-lg shadow-pink-600/30" 
                      : "text-gray-400 hover:text-white hover:bg-gray-800/70"
                  )}
                  title={isSidebarCollapsed ? item.label : undefined}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={cn("w-5 h-5 shrink-0 transition-transform group-hover:scale-110", isActive ? "text-white" : "text-gray-400 group-hover:text-pink-400")} />
                    {!isSidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </div>

                  {!isSidebarCollapsed && item.badge !== undefined && (
                    <span className={cn(
                      "text-[10px] px-2.5 py-0.5 rounded-full font-black ml-2 shrink-0",
                      isActive ? "bg-white text-pink-600" : "bg-gray-800 text-pink-400 border border-pink-500/20"
                    )}>
                      {item.badge}
                    </span>
                  )}

                  {/* Desktop Hover Tooltip for Collapsed Sidebar */}
                  {isSidebarCollapsed && (
                    <div className="absolute left-full ml-3 px-3 py-1.5 bg-gray-900 text-white text-xs font-bold rounded-xl whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity shadow-xl z-50 border border-gray-700">
                      {item.label}
                    </div>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Footer */}
          <div className="p-4 border-t border-gray-800/80 bg-gray-950/40">
            {!isSidebarCollapsed ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5 overflow-hidden">
                  <div className="w-8 h-8 rounded-full bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 font-black text-xs shrink-0">
                    {user?.email?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold text-white truncate">{user?.email}</p>
                    <p className="text-[10px] text-gray-400">Compte Admin</p>
                  </div>
                </div>
                <button 
                  onClick={() => signOut(auth)} 
                  className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-xl transition-colors shrink-0"
                  title="Déconnexion"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => signOut(auth)} 
                className="w-full flex items-center justify-center p-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-xl transition-colors"
                title="Déconnexion"
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 p-4 sm:p-8 bg-gray-50/50 overflow-y-auto">

      {/* Tab Contents */}
      {activeTab === 'general' && (
        <div className="space-y-12">
          {/* Main stats counters */}
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Total Candidats</p>
              <p className="text-4xl font-black text-gray-900 mt-2">{candidates.length}</p>
            </div>
            <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Total Votes</p>
              <p className="text-4xl font-black text-pink-600 mt-2">{candidates.reduce((acc, curr) => acc + curr.voteCount, 0)}</p>
            </div>
            <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Revenus Est.</p>
              <p className="text-4xl font-black text-green-600 mt-2">{(candidates.reduce((acc, curr) => acc + curr.voteCount, 0) * (settings?.votePrice || 0)).toLocaleString()} FCFA</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* FedaPay Config */}
            <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm h-fit">
              <div className="flex items-center space-x-3 mb-6">
                <CreditCard className="w-6 h-6 text-pink-600" />
                <div>
                  <h2 className="text-xl font-bold">Configuration FedaPay</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Agrégateur de paiement Mobile Money & Cartes</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Environnement FedaPay</label>
                  <select 
                    value={fedaPayEnvironment} 
                    onChange={(e) => setFedaPayEnvironment(e.target.value as 'live' | 'sandbox')}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold text-xs" 
                  >
                    <option value="live">Live (Production)</option>
                    <option value="sandbox">Sandbox (Test / Démo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clé Publique (Public Key)</label>
                  <input 
                    type="text" 
                    value={fedaPayPublicKey} 
                    onChange={(e) => setFedaPayPublicKey(e.target.value)}
                    placeholder="pk_live_..."
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-mono text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clé Secrète (Secret Key)</label>
                  <input 
                    type="password" 
                    value={fedaPaySecretKey} 
                    onChange={(e) => setFedaPaySecretKey(e.target.value)}
                    placeholder="sk_live_..."
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-mono text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prix d'un Vote (FCFA)</label>
                  <input 
                    type="number" 
                    value={votePrice} 
                    onChange={(e) => setVotePrice(Number(e.target.value))}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold" 
                  />
                </div>

                {/* Webhook URL Helper Box */}
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-700">URL Webhook FedaPay</span>
                    <button
                      type="button"
                      onClick={() => {
                        const webhookUrl = `${window.location.origin}/api/fedapay-webhook`;
                        navigator.clipboard.writeText(webhookUrl);
                        alert('URL Webhook copiée !');
                      }}
                      className="text-xs font-bold text-pink-600 hover:underline flex items-center space-x-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copier</span>
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-gray-600 bg-white p-2 rounded-lg border border-gray-200 break-all">
                    {typeof window !== 'undefined' ? `${window.location.origin}/api/fedapay-webhook` : 'https://fesmoda.online/api/fedapay-webhook'}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    Saisissez cette URL dans votre dashboard FedaPay (Menu Développeurs &gt; Webhooks) pour la synchronisation automatique des votes.
                  </p>
                </div>

                {/* Eligibility & Ranking Rules Section */}
                <div className="pt-4 border-t border-gray-100 space-y-4">
                  <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center space-x-2">
                    <Trophy className="w-4 h-4 text-pink-600" />
                    <span>Règles d'Éligibilité & Visibilité</span>
                  </h3>

                  {/* 1. Global Goal Threshold Toggle */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">Objectif Global de Votes Requis (Seuil Fixe)</p>
                        <p className="text-xs text-gray-500">Activer ou désactiver l'obligation d'atteindre un quota fixe de votes.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsGoalEligibilityEnabled(!isGoalEligibilityEnabled)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-xs font-black transition-all shadow-sm",
                          isGoalEligibilityEnabled ? "bg-green-600 text-white" : "bg-gray-300 text-gray-700"
                        )}
                      >
                        {isGoalEligibilityEnabled ? "Activé" : "Désactivé"}
                      </button>
                    </div>

                    {isGoalEligibilityEnabled && (
                      <div className="pt-2 border-t border-gray-200/60">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Quota Global de Votes</label>
                        <input 
                          type="number" 
                          value={globalVoteGoal} 
                          onChange={(e) => setGlobalVoteGoal(Number(e.target.value))}
                          placeholder="Ex: 2000"
                          className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold text-sm bg-white" 
                        />
                      </div>
                    )}
                  </div>

                  {/* 2. Top Rank Leaderboard Eligibility */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">Éligibilité & Positionnement Dynamique par Rang (Score)</p>
                        <p className="text-xs text-gray-500">Positionne et qualifie automatiquement les candidats du 1er au 3ème rang selon le plus grand score.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUseTopRankEligibility(!useTopRankEligibility)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-xs font-black transition-all shadow-sm",
                          useTopRankEligibility ? "bg-pink-600 text-white" : "bg-gray-300 text-gray-700"
                        )}
                      >
                        {useTopRankEligibility ? "Activé (Top Score)" : "Désactivé"}
                      </button>
                    </div>

                    {useTopRankEligibility && (
                      <div className="pt-2 border-t border-gray-200/60 flex items-center space-x-3">
                        <label className="text-xs font-bold text-gray-700 whitespace-nowrap">Nombre de rangs éligibles :</label>
                        <input 
                          type="number" 
                          min="1"
                          max="10"
                          value={topRankCount} 
                          onChange={(e) => setTopRankCount(Number(e.target.value))}
                          className="w-20 px-3 py-1.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold text-xs bg-white text-center" 
                        />
                        <span className="text-[11px] text-gray-500">(Par défaut : Top 3 - 1er au 3ème)</span>
                      </div>
                    )}
                  </div>

                  {/* 3. Public Badge Visibility Toggle */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">Visibilité Publique du Mention "Éligible"</p>
                        <p className="text-xs text-gray-500">Masquer la mention "Éligible" incite tous les candidats à continuer de bien voter et créer la tendance.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowEligibilityBadge(!showEligibilityBadge)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-xs font-black transition-all shadow-sm",
                          showEligibilityBadge ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"
                        )}
                      >
                        {showEligibilityBadge ? "Affiché" : "Masqué"}
                      </button>
                    </div>
                  </div>

                  {/* 4. Candidate Categories Management Card */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Tag className="w-4 h-4 text-pink-600" />
                        <h4 className="text-sm font-bold text-gray-900">Catégories de Candidats Personnalisées</h4>
                      </div>
                      <span className="text-xs bg-pink-100 text-pink-700 px-2.5 py-0.5 rounded-full font-bold">
                        {candidateCategories.length} catégorie{candidateCategories.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    <p className="text-xs text-gray-500">
                      Définissez les catégories affichées pour les filtres publics et la sélection lors de l'inscription/édition des candidats.
                    </p>

                    {/* Current categories badges */}
                    <div className="flex flex-wrap gap-2">
                      {candidateCategories.map((cat) => (
                        <div 
                          key={cat} 
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-pink-200 rounded-xl text-xs font-bold text-gray-800 shadow-sm"
                        >
                          <span>{cat}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCategory(cat)}
                            className="p-0.5 text-gray-400 hover:text-red-500 transition-colors"
                            title="Supprimer la catégorie"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Add new category inline form */}
                    <div className="flex items-center space-x-2 pt-2 border-t border-gray-200/60">
                      <input 
                        type="text" 
                        value={newCategoryInput} 
                        onChange={(e) => setNewCategoryInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCategory();
                          }
                        }}
                        placeholder="Ex: Stylisme, Mannequinat, Modélisme..."
                        className="flex-1 px-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none text-xs font-medium bg-white" 
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="px-4 py-2 bg-pink-600 text-white rounded-xl text-xs font-bold hover:bg-pink-700 transition-colors flex items-center space-x-1 shadow-sm shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Ajouter</span>
                      </button>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleSaveSettings}
                  disabled={isSaving}
                  className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold hover:bg-pink-700 transition-colors disabled:opacity-50 shadow-md shadow-pink-100 mt-4"
                >
                  {isSaving ? 'Sauvegarde...' : 'Sauvegarder la configuration & les règles'}
                </button>
              </div>
            </div>

            {/* Live Vote Feed */}
            <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm">
              <div className="flex items-center space-x-3 mb-6">
                <BarChart3 className="w-6 h-6 text-pink-600" />
                <h2 className="text-xl font-bold">Flux de Votes en Direct</h2>
              </div>
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {votes.length === 0 ? (
                  <div className="text-center py-10 text-gray-400 italic">Aucun vote enregistré</div>
                ) : (
                  votes.map((v) => {
                    const cand = candidates.find(c => c.id === v.candidateId);
                    return (
                      <div key={v.id} className="flex items-center justify-between p-4 rounded-2xl bg-pink-50/50 border border-pink-100">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 font-bold">
                            {v.voterEmail[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">{v.voterEmail}</p>
                            <p className="text-xs text-gray-500">A voté pour <span className="text-pink-600 font-bold">{cand?.name || 'Candidat inconnu'}</span></p>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="text-[9px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded uppercase tracking-tighter">ID: {v.transactionId}</span>
                              <span className={cn(
                                "text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider",
                                v.paymentStatus === 'completed' ? "bg-green-100 text-green-600" : "bg-yellow-100 text-yellow-600"
                              )}>
                                {v.paymentStatus}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-pink-600">+{v.amount} Votes</p>
                          <p className="text-[10px] text-gray-400">{new Date(v.createdAt).toLocaleTimeString()}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Purge & Reset Demo Data Panel */}
          <div className="p-8 bg-gradient-to-br from-red-50/70 via-white to-pink-50/50 rounded-3xl border-2 border-red-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-red-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900">Réinitialisation & Purge des Données Démo</h2>
                  <p className="text-xs text-gray-600 mt-0.5">Effacez les données de test/démonstration du site pour démarrer une nouvelle édition de FESMODA en toute propreté.</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPurgeModalOpen(true)}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-2"
                >
                  <Filter className="w-4 h-4" />
                  <span>Purge Sélective</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePurgeSelectedData(true)}
                  disabled={isPurging}
                  className="px-4 py-2.5 bg-red-800 hover:bg-red-900 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 disabled:opacity-50"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Purger TOUT en 1 Clic</span>
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 bg-white rounded-2xl border border-red-100 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-gray-700">
                  <span>Candidats & Votes</span>
                  <span className="text-pink-600 font-extrabold">{candidates.length} candid. / {candidates.reduce((a, b) => a + b.voteCount, 0)} votes</span>
                </div>
                <p className="text-[11px] text-gray-500">Efface tous les candidats et remet le compteur de votes à zéro.</p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-red-100 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-gray-700">
                  <span>Blogs & Publications</span>
                  <span className="text-pink-600 font-extrabold">{blogs.length} articles / {prizes.length} prix</span>
                </div>
                <p className="text-[11px] text-gray-500">Efface les actualités et les prix enregistrés.</p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-red-100 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-gray-700">
                  <span>Partenaires & Messages</span>
                  <span className="text-pink-600 font-extrabold">{partners.length} part. / {contacts.length} msg</span>
                </div>
                <p className="text-[11px] text-gray-500">Efface les partenaires et l'historique des contacts.</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-red-100">
              <span className="text-xs text-gray-500 italic">Nettoyer les données démo (Amina, Marc, Sonia) ?</span>
              <button
                type="button"
                onClick={handleCleanDemoCandidates}
                disabled={isPurging}
                className="px-3.5 py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold text-xs rounded-xl border border-pink-200 transition-colors flex items-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Nettoyer Candidats Démo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawals & Revenues Tab */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-8 animate-fade-in">
          {/* Header Bar */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-3xl border border-pink-100 shadow-sm">
            <div>
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight flex items-center space-x-2">
                <Wallet className="w-7 h-7 text-pink-600" />
                <span>Gestion des Retraits & Revenus</span>
              </h2>
              <p className="text-sm text-gray-500 mt-1">Consultez les revenus cumulés des votes, suivez l'état des décaissements et générez les rapports financiers.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setIsWithdrawalReportModalOpen(true)}
                className="px-5 py-3 bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold text-xs uppercase tracking-wider rounded-2xl border border-pink-200 shadow-sm flex items-center space-x-2 transition-all"
              >
                <FileText className="w-4 h-4" />
                <span>Rapport & Bilan</span>
              </button>

              <button
                onClick={exportWithdrawalsCSV}
                className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs uppercase tracking-wider rounded-2xl border border-gray-200 shadow-sm flex items-center space-x-2 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Exporter CSV</span>
              </button>

              <button
                onClick={() => setIsWithdrawModalOpen(true)}
                className="px-6 py-3.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-600/20 flex items-center space-x-2 transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <ArrowUpRight className="w-5 h-5" />
                <span>Faire un Retrait</span>
              </button>
            </div>
          </div>

          {/* Financial Summary Cards */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Total Revenue */}
            <div className="p-6 bg-gradient-to-br from-gray-900 to-gray-800 text-white rounded-3xl border border-gray-800 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <DollarSign className="w-32 h-32" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Revenus Totaux Collectés</p>
              <p className="text-3xl sm:text-4xl font-black mt-3 text-white">
                {totalRevenue.toLocaleString()} <span className="text-lg font-bold text-pink-400">FCFA</span>
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Basé sur {totalVotesCount.toLocaleString()} votes au prix de {pricePerVote} FCFA / vote
              </p>
            </div>

            {/* Total Withdrawn */}
            <div className="p-6 bg-white rounded-3xl border border-pink-100 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-5 text-gray-900">
                <ArrowUpRight className="w-32 h-32" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Total Retiré & Engagé</p>
              <p className="text-3xl sm:text-4xl font-black mt-3 text-rose-600">
                {totalWithdrawn.toLocaleString()} <span className="text-lg font-bold text-rose-400">FCFA</span>
              </p>
              <p className="text-xs text-gray-500 mt-2">
                {withdrawals.length} opération(s) de retrait enregistrée(s)
              </p>
            </div>

            {/* Available Balance */}
            <div className="p-6 bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-3xl shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <Wallet className="w-32 h-32" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Solde Disponible</p>
              <p className="text-3xl sm:text-4xl font-black mt-3 text-white">
                {availableBalance.toLocaleString()} <span className="text-lg font-bold text-emerald-200">FCFA</span>
              </p>
              <p className="text-xs text-emerald-100 mt-2">
                Fonds nets prêts au retrait immédiat
              </p>
            </div>
          </div>

          {/* Withdrawal History & Filters Table */}
          <div className="bg-white rounded-3xl border border-pink-100 shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Historique des Retraits Lancés</h3>
                <p className="text-xs text-gray-500">Liste exhaustive et suivi de tous les décaissements de fonds</p>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center space-x-1 bg-gray-100/80 p-1 rounded-2xl border border-gray-200/60 self-start sm:self-auto">
                <button
                  onClick={() => setWithdrawalFilterStatus('all')}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                    withdrawalFilterStatus === 'all' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  Tous ({withdrawals.length})
                </button>
                <button
                  onClick={() => setWithdrawalFilterStatus('completed')}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                    withdrawalFilterStatus === 'completed' ? "bg-emerald-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  Complétés ({withdrawals.filter(w => w.status === 'completed').length})
                </button>
                <button
                  onClick={() => setWithdrawalFilterStatus('pending')}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                    withdrawalFilterStatus === 'pending' ? "bg-amber-500 text-white shadow-sm" : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  En attente ({withdrawals.filter(w => w.status === 'pending').length})
                </button>
                <button
                  onClick={() => setWithdrawalFilterStatus('cancelled')}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                    withdrawalFilterStatus === 'cancelled' ? "bg-rose-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  Annulés ({withdrawals.filter(w => w.status === 'cancelled').length})
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={withdrawalSearch}
                onChange={(e) => setWithdrawalSearch(e.target.value)}
                placeholder="Rechercher par nom de compte, téléphone, banque, référence..."
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all"
              />
              {withdrawalSearch && (
                <button
                  onClick={() => setWithdrawalSearch('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 hover:text-gray-600"
                >
                  Effacer
                </button>
              )}
            </div>

            {filteredWithdrawals.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-gray-100 rounded-2xl">
                <Wallet className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-bold">Aucun retrait correspondant trouvé.</p>
                <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
                  {withdrawalSearch || withdrawalFilterStatus !== 'all' 
                    ? "Essayez de modifier vos filtres de recherche." 
                    : "Cliquez sur 'Faire un Retrait' ci-dessus pour transférer vos revenus des votes vers votre Mobile Money ou compte bancaire."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] font-black text-gray-400 uppercase tracking-wider bg-gray-50/50">
                      <th className="py-3 px-4">Date & Réf</th>
                      <th className="py-3 px-4">Mode de Paiement</th>
                      <th className="py-3 px-4">Titulaire / Coordonnées</th>
                      <th className="py-3 px-4">Montant (FCFA)</th>
                      <th className="py-3 px-4">Statut Du Retrait</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredWithdrawals.map((w) => (
                      <tr key={w.id} className="hover:bg-pink-50/30 transition-colors">
                        <td className="py-4 px-4">
                          <p className="font-bold text-gray-900">{new Date(w.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                          <p className="text-[10px] text-gray-400 font-mono">ID: {w.id.substring(0, 10)}</p>
                        </td>
                        <td className="py-4 px-4 font-medium text-gray-700">
                          {w.paymentMethod === 'momo_mtn' && <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-yellow-100 text-yellow-800">📱 MTN MoMo</span>}
                          {w.paymentMethod === 'momo_moov' && <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-100 text-blue-800">📱 Moov Money</span>}
                          {w.paymentMethod === 'momo_celtiis' && <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-100 text-purple-800">📱 Celtiis Cash</span>}
                          {w.paymentMethod === 'wave' && <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-100 text-sky-800">🌊 Wave</span>}
                          {w.paymentMethod === 'bank_transfer' && <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800">🏦 Virement Bancaire</span>}
                          {w.paymentMethod === 'other' && <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-gray-100 text-gray-800">Autre</span>}
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-bold text-gray-900">{w.accountName}</p>
                          <p className="text-xs text-gray-500 font-mono">{w.phoneNumber || w.accountNumber || 'N/A'}</p>
                          {w.bankName && <p className="text-[11px] text-gray-400">{w.bankName}</p>}
                          {w.notes && <p className="text-[10px] text-gray-400 italic mt-0.5">"{w.notes}"</p>}
                        </td>
                        <td className="py-4 px-4 font-black text-rose-600 text-base">
                          -{w.amount.toLocaleString()} FCFA
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-2">
                            {w.status === 'completed' && (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Complété</span>
                              </span>
                            )}
                            {w.status === 'pending' && (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
                                <Clock className="w-3.5 h-3.5" />
                                <span>En Attente</span>
                              </span>
                            )}
                            {w.status === 'cancelled' && (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Annulé</span>
                              </span>
                            )}

                            {/* Change status menu */}
                            <select
                              value={w.status}
                              onChange={(e) => handleUpdateWithdrawalStatus(w.id, e.target.value as any)}
                              className="text-[10px] font-bold py-1 px-2 bg-gray-100 border border-gray-200 rounded-lg text-gray-600 focus:outline-none cursor-pointer"
                              title="Modifier le statut"
                            >
                              <option value="completed">Changer: Complété</option>
                              <option value="pending">Changer: En attente</option>
                              <option value="cancelled">Changer: Annulé</option>
                            </select>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => setSelectedWithdrawalReceipt(w)}
                              className="p-2 text-pink-600 hover:bg-pink-50 rounded-xl transition-colors"
                              title="Voir / Imprimer le Reçu"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteWithdrawal(w.id)}
                              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                              title="Supprimer la fiche"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* New Withdrawal Form Modal */}
          {isWithdrawModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-pink-100 relative max-h-[90vh] overflow-y-auto text-left"
              >
                <button
                  onClick={() => setIsWithdrawModalOpen(false)}
                  className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-3 bg-pink-100 text-pink-600 rounded-2xl">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-gray-900 uppercase">Demande de Retrait</h3>
                    <p className="text-xs text-gray-500">Solde disponible : <span className="font-bold text-emerald-600">{availableBalance.toLocaleString()} FCFA</span></p>
                  </div>
                </div>

                <form onSubmit={handleCreateWithdrawal} className="space-y-5">
                  {/* Montant */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Montant à retirer (FCFA) *</label>
                    <div className="relative">
                      <input
                        type="number"
                        required
                        min="100"
                        max={availableBalance}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="Ex: 50000"
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-bold text-lg text-gray-900"
                      />
                      <button
                        type="button"
                        onClick={() => setWithdrawAmount(availableBalance)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold bg-pink-50 text-pink-600 hover:bg-pink-100 px-3 py-1.5 rounded-xl border border-pink-200 transition-colors"
                      >
                        Tout retirer
                      </button>
                    </div>
                  </div>

                  {/* Mode de paiement */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Mode de Réception *</label>
                    <select
                      value={withdrawMethod}
                      onChange={(e) => setWithdrawMethod(e.target.value as any)}
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-bold text-sm bg-white"
                    >
                      <option value="momo_mtn">📱 MTN Mobile Money</option>
                      <option value="momo_moov">📱 Moov Money</option>
                      <option value="momo_celtiis">📱 Celtiis Cash</option>
                      <option value="wave">🌊 Wave</option>
                      <option value="bank_transfer">🏦 Virement Bancaire</option>
                      <option value="other">Autre moyen</option>
                    </select>
                  </div>

                  {/* Statut initial */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Statut Initial du Décaissement *</label>
                    <select
                      value={withdrawStatus}
                      onChange={(e) => setWithdrawStatus(e.target.value as any)}
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-bold text-sm bg-white"
                    >
                      <option value="completed">✅ Exécuté / Déboursé Immédiatement</option>
                      <option value="pending">⏳ En Attente de Validation / Traitement</option>
                    </select>
                  </div>

                  {/* Titulaire du compte */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Nom & Prénom du Titulaire *</label>
                    <input
                      type="text"
                      required
                      value={withdrawAccountName}
                      onChange={(e) => setWithdrawAccountName(e.target.value)}
                      placeholder="Ex: Kael SANDE / FESMODA SARL"
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium text-sm"
                    />
                  </div>

                  {/* Phone Number (if Mobile Money or Wave) */}
                  {(withdrawMethod === 'momo_mtn' || withdrawMethod === 'momo_moov' || withdrawMethod === 'momo_celtiis' || withdrawMethod === 'wave') && (
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Numéro de Téléphone *</label>
                      <input
                        type="tel"
                        required
                        value={withdrawPhone}
                        onChange={(e) => setWithdrawPhone(e.target.value)}
                        placeholder="Ex: +229 01 97 XX XX XX"
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium text-sm"
                      />
                    </div>
                  )}

                  {/* Bank details (if Virement Bancaire) */}
                  {withdrawMethod === 'bank_transfer' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Nom de la Banque</label>
                        <input
                          type="text"
                          value={withdrawBankName}
                          onChange={(e) => setWithdrawBankName(e.target.value)}
                          placeholder="Ex: BOA Bénin, Ecobank, UBA..."
                          className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Numéro de Compte / IBAN</label>
                        <input
                          type="text"
                          value={withdrawAccountNumber}
                          onChange={(e) => setWithdrawAccountNumber(e.target.value)}
                          placeholder="Ex: BJ660 01001 0123456789 01"
                          className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium text-sm"
                        />
                      </div>
                    </>
                  )}

                  {/* Note / Motif */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Note / Référence (Optionnel)</label>
                    <input
                      type="text"
                      value={withdrawNotes}
                      onChange={(e) => setWithdrawNotes(e.target.value)}
                      placeholder="Ex: Retrait des revenus de votes FESMODA 2026"
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium text-sm"
                    />
                  </div>

                  <div className="pt-4 flex items-center justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setIsWithdrawModalOpen(false)}
                      className="px-6 py-3 text-sm font-bold text-gray-500 hover:text-gray-700 rounded-2xl transition-colors"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingWithdrawal}
                      className="px-8 py-3.5 bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-600/30 transition-all disabled:opacity-50 flex items-center space-x-2"
                    >
                      {isSubmittingWithdrawal ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Traitement...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirmer le Retrait</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}

          {/* Full Financial Report Modal ("Rapport des Retraits Lancés") */}
          {isWithdrawalReportModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in print:p-0">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-10 shadow-2xl border border-pink-100 relative max-h-[92vh] overflow-y-auto text-left space-y-8 print:max-h-none print:shadow-none print:border-none print:rounded-none"
              >
                {/* Header & Actions */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-gray-200 print:pb-2">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-pink-600 text-white rounded-2xl print:hidden">
                      <FileText className="w-8 h-8" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">RAPPORT FINANCIER DES RETRAITS</h2>
                      <p className="text-xs text-gray-500">Bilan officiel des opérations de décaissement — FESMODA 2026</p>
                      <p className="text-[11px] text-gray-400 mt-0.5 font-mono">Généré le {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 print:hidden">
                    <button
                      onClick={() => window.print()}
                      className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold uppercase rounded-xl flex items-center space-x-2 transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Imprimer / PDF</span>
                    </button>
                    <button
                      onClick={exportWithdrawalsCSV}
                      className="px-4 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold uppercase rounded-xl flex items-center space-x-2 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>CSV</span>
                    </button>
                    <button
                      onClick={() => setIsWithdrawalReportModalOpen(false)}
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                {/* Key Metrics Overview */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <p className="text-[10px] font-bold uppercase text-gray-500">Revenus Ventes Votes</p>
                    <p className="text-xl font-black text-gray-900 mt-1">{totalRevenue.toLocaleString()} FCFA</p>
                  </div>
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">Retraits Exécutés</p>
                    <p className="text-xl font-black text-emerald-700 mt-1">
                      {withdrawals.filter(w => w.status === 'completed').reduce((sum, w) => sum + w.amount, 0).toLocaleString()} FCFA
                    </p>
                  </div>
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200">
                    <p className="text-[10px] font-bold uppercase text-amber-700">Retraits En Attente</p>
                    <p className="text-xl font-black text-amber-700 mt-1">
                      {withdrawals.filter(w => w.status === 'pending').reduce((sum, w) => sum + w.amount, 0).toLocaleString()} FCFA
                    </p>
                  </div>
                  <div className="p-4 bg-pink-50 rounded-2xl border border-pink-200">
                    <p className="text-[10px] font-bold uppercase text-pink-700">Solde Net Restant</p>
                    <p className="text-xl font-black text-pink-700 mt-1">{availableBalance.toLocaleString()} FCFA</p>
                  </div>
                </div>

                {/* Breakdown By Channel */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-wider">Répartition par Canal de Paiement</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {[
                      { key: 'momo_mtn', label: 'MTN MoMo', icon: '📱' },
                      { key: 'momo_moov', label: 'Moov Money', icon: '📱' },
                      { key: 'momo_celtiis', label: 'Celtiis Cash', icon: '📱' },
                      { key: 'wave', label: 'Wave', icon: '🌊' },
                      { key: 'bank_transfer', label: 'Virement', icon: '🏦' }
                    ].map(item => {
                      const items = withdrawals.filter(w => w.paymentMethod === item.key);
                      const sum = items.reduce((acc, curr) => acc + curr.amount, 0);
                      return (
                        <div key={item.key} className="p-3 bg-white rounded-xl border border-gray-200 text-center">
                          <p className="text-xs font-bold text-gray-700">{item.icon} {item.label}</p>
                          <p className="text-sm font-black text-pink-600 mt-1">{sum.toLocaleString()} F</p>
                          <p className="text-[10px] text-gray-400">{items.length} opération(s)</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Detailed Table */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-wider">Détail des Opérations de Retrait Lancées</h3>
                  <div className="overflow-x-auto border border-gray-200 rounded-2xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-100 text-gray-600 uppercase font-bold text-[10px] border-b border-gray-200">
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Réf</th>
                          <th className="py-2.5 px-3">Canal</th>
                          <th className="py-2.5 px-3">Bénéficiaire</th>
                          <th className="py-2.5 px-3">Numéro / Compte</th>
                          <th className="py-2.5 px-3">Montant</th>
                          <th className="py-2.5 px-3">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {withdrawals.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-gray-400">Aucune opération enregistrée.</td>
                          </tr>
                        ) : (
                          withdrawals.map((w) => (
                            <tr key={w.id} className="hover:bg-gray-50">
                              <td className="py-2.5 px-3 font-medium text-gray-700">
                                {new Date(w.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[10px] text-gray-400">{w.id.substring(0, 8)}</td>
                              <td className="py-2.5 px-3 font-bold text-gray-800 uppercase">{w.paymentMethod}</td>
                              <td className="py-2.5 px-3 font-bold text-gray-900">{w.accountName}</td>
                              <td className="py-2.5 px-3 font-mono text-gray-600">{w.phoneNumber || w.accountNumber || 'N/A'}</td>
                              <td className="py-2.5 px-3 font-black text-rose-600">-{w.amount.toLocaleString()} FCFA</td>
                              <td className="py-2.5 px-3">
                                <span className={cn(
                                  "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase",
                                  w.status === 'completed' && "bg-emerald-100 text-emerald-800",
                                  w.status === 'pending' && "bg-amber-100 text-amber-800",
                                  w.status === 'cancelled' && "bg-rose-100 text-rose-800"
                                )}>
                                  {w.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Signatures Footer for printable report */}
                <div className="pt-8 border-t border-gray-200 grid grid-cols-2 gap-8 text-xs text-gray-500 text-center">
                  <div>
                    <p className="font-bold text-gray-900 mb-8 uppercase">La Direction Financière FESMODA</p>
                    <p className="text-[10px] italic">Signature & Cachet</p>
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 mb-8 uppercase">L'Agent de Validation</p>
                    <p className="text-[10px] italic">{user?.email || 'admin@fesmoda.com'}</p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Individual Withdrawal Receipt Modal */}
          {selectedWithdrawalReceipt && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-pink-100 relative text-left space-y-6"
              >
                <button
                  onClick={() => setSelectedWithdrawalReceipt(null)}
                  className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="text-center pb-4 border-b border-gray-100 space-y-1">
                  <div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-2xl flex items-center justify-center mx-auto mb-2">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-black text-gray-900 uppercase">REÇU DE DÉCAISSEMENT</h3>
                  <p className="text-xs text-pink-600 font-mono font-bold">Réf: {selectedWithdrawalReceipt.id}</p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-500">Date d'opération :</span>
                    <span className="font-bold text-gray-900">{new Date(selectedWithdrawalReceipt.createdAt).toLocaleString('fr-FR')}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-500">Montant décaissé :</span>
                    <span className="font-black text-rose-600 text-sm">-{selectedWithdrawalReceipt.amount.toLocaleString()} FCFA</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-500">Canal de réception :</span>
                    <span className="font-bold text-gray-900 uppercase">{selectedWithdrawalReceipt.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-500">Titulaire :</span>
                    <span className="font-bold text-gray-900">{selectedWithdrawalReceipt.accountName}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-500">Numéro / Compte :</span>
                    <span className="font-mono font-bold text-gray-800">{selectedWithdrawalReceipt.phoneNumber || selectedWithdrawalReceipt.accountNumber || 'N/A'}</span>
                  </div>
                  {selectedWithdrawalReceipt.bankName && (
                    <div className="flex justify-between py-1.5 border-b border-gray-100">
                      <span className="text-gray-500">Banque :</span>
                      <span className="font-bold text-gray-900">{selectedWithdrawalReceipt.bankName}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1.5 border-b border-gray-100">
                    <span className="text-gray-500">Statut :</span>
                    <span className="font-bold uppercase text-emerald-600">{selectedWithdrawalReceipt.status}</span>
                  </div>
                  {selectedWithdrawalReceipt.notes && (
                    <div className="py-2 bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-600">
                      <p className="font-bold text-[10px] text-gray-400 uppercase">Note / Motif :</p>
                      <p className="mt-0.5">{selectedWithdrawalReceipt.notes}</p>
                    </div>
                  )}
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    onClick={() => window.print()}
                    className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs uppercase tracking-wider rounded-2xl flex items-center justify-center space-x-2 transition-colors shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer ce Reçu</span>
                  </button>
                  <button
                    onClick={() => setSelectedWithdrawalReceipt(null)}
                    className="w-full py-2.5 text-gray-400 hover:text-gray-600 font-bold text-xs text-center"
                  >
                    Fermer
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'votes' && (
        <div className="space-y-8 animate-fade-in">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-pink-100 shadow-sm">
            <div>
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight flex items-center space-x-2">
                <CheckCircle2 className="w-7 h-7 text-pink-600" />
                <span>Suivi des Paiements & Contrôle des Votes</span>
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Vérifiez le statut des paiements enregistrés par FedaPay. Les votes dont le paiement n'a pas été validé sont automatiquement annulés.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold bg-pink-50 text-pink-600 px-3 py-1.5 rounded-2xl border border-pink-100">
                {votes.length} Transaction(s) Totale(s)
              </span>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Validated Votes */}
            <div className="p-5 bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-3xl shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <CheckCircle2 className="w-24 h-24" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">Votes Validés</p>
              <p className="text-2xl sm:text-3xl font-black mt-2">
                {votes.filter(v => v.paymentStatus === 'completed').reduce((sum, v) => sum + v.amount, 0).toLocaleString('fr-FR')}
              </p>
              <p className="text-[10px] text-emerald-100 mt-1">
                Paiements confirmés par FedaPay
              </p>
            </div>

            {/* Cancelled / Failed Votes */}
            <div className="p-5 bg-gradient-to-br from-red-600 to-rose-700 text-white rounded-3xl shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <XCircle className="w-24 h-24" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-100">Votes Annulés / Échoués</p>
              <p className="text-2xl sm:text-3xl font-black mt-2">
                {votes.filter(v => v.paymentStatus === 'cancelled' || v.paymentStatus === 'failed').reduce((sum, v) => sum + v.amount, 0).toLocaleString('fr-FR')}
              </p>
              <p className="text-[10px] text-red-100 mt-1">
                Paiements non validés ou interrompus
              </p>
            </div>

            {/* Net Revenue Validated */}
            <div className="p-5 bg-gray-900 text-white rounded-3xl shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <DollarSign className="w-24 h-24" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-pink-400">Chiffre d'Affaire Validé</p>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-white">
                {(votes.filter(v => v.paymentStatus === 'completed').reduce((sum, v) => sum + v.amount, 0) * pricePerVote).toLocaleString('fr-FR')} <span className="text-xs font-bold text-pink-400">FCFA</span>
              </p>
              <p className="text-[10px] text-gray-400 mt-1">
                Basé sur {pricePerVote} FCFA / vote
              </p>
            </div>

            {/* Success Rate */}
            <div className="p-5 bg-white border border-pink-100 rounded-3xl shadow-sm relative overflow-hidden">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Taux de Validation</p>
              <p className="text-2xl sm:text-3xl font-black mt-2 text-pink-600">
                {votes.length > 0
                  ? Math.round((votes.filter(v => v.paymentStatus === 'completed').length / votes.length) * 100)
                  : 100}%
              </p>
              <p className="text-[10px] text-gray-500 mt-1">
                Ratio des paiements FedaPay approuvés
              </p>
            </div>
          </div>

          {/* Filters & Search Table */}
          <div className="bg-white rounded-3xl border border-pink-100 shadow-sm p-6 space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              {/* Filter Tabs */}
              <div className="flex bg-gray-100 p-1.5 rounded-2xl self-start">
                <button
                  onClick={() => setVoteFilter('all')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                    voteFilter === 'all' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  Tous ({votes.length})
                </button>
                <button
                  onClick={() => setVoteFilter('completed')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1",
                    voteFilter === 'completed' ? "bg-emerald-600 text-white shadow-sm" : "text-emerald-700 hover:text-emerald-900"
                  )}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Validés ({votes.filter(v => v.paymentStatus === 'completed').length})</span>
                </button>
                <button
                  onClick={() => setVoteFilter('cancelled')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1",
                    voteFilter === 'cancelled' ? "bg-red-600 text-white shadow-sm" : "text-red-700 hover:text-red-900"
                  )}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Annulés / Échoués ({votes.filter(v => v.paymentStatus === 'cancelled' || v.paymentStatus === 'failed').length})</span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative md:w-72">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher candidat, email, réf..."
                  value={voteSearch}
                  onChange={(e) => setVoteSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 text-xs font-medium focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>
            </div>

            {/* Table */}
            {filteredVotes.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-gray-100 rounded-2xl">
                <VoteIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-bold">Aucun enregistrement de vote correspondant.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] font-black text-gray-400 uppercase tracking-wider bg-gray-50/50">
                      <th className="py-3.5 px-4">Date & Réf FedaPay</th>
                      <th className="py-3.5 px-4">Candidat</th>
                      <th className="py-3.5 px-4">Votant</th>
                      <th className="py-3.5 px-4">Nombre & Montant</th>
                      <th className="py-3.5 px-4">Statut Paiement</th>
                      <th className="py-3.5 px-4 text-right">Contrôle / Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredVotes.map((v) => {
                      const candName = getCandidateName(v.candidateId);
                      const isCompleted = v.paymentStatus === 'completed';

                      return (
                        <tr key={v.id} className="hover:bg-pink-50/20 transition-colors">
                          <td className="py-4 px-4">
                            <p className="font-bold text-gray-900">{new Date(v.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                            <p className="text-[11px] font-mono text-gray-400 font-semibold">{v.transactionId || v.id}</p>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-black text-gray-900">{candName}</p>
                            <p className="text-[10px] text-gray-400">ID: {v.candidateId}</p>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-bold text-gray-800">{v.voterName || v.voterEmail || 'Anonyme'}</p>
                            <p className="text-xs text-gray-500">{v.voterPhone || v.voterEmail || 'visiteur@fesmoda.com'}</p>
                            {v.paymentMethod && <p className="text-[10px] text-pink-600 font-semibold">{v.paymentMethod}</p>}
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-black text-gray-900 text-base">{v.amount} Vote(s)</p>
                            <p className="text-xs text-pink-600 font-bold">{(v.amount * pricePerVote).toLocaleString('fr-FR')} FCFA</p>
                          </td>
                          <td className="py-4 px-4">
                            {isCompleted ? (
                              <div>
                                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Paiement Validé</span>
                                </span>
                                <p className="text-[10px] text-gray-400 mt-1">Vote comptabilisé</p>
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
                                  <XCircle className="w-3.5 h-3.5 text-red-600" />
                                  <span>Vote Annulé</span>
                                </span>
                                {v.failureReason && <p className="text-[10px] text-red-600 font-medium mt-1 max-w-xs truncate">{v.failureReason}</p>}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => handleVerifyFedaPayTransaction(v)}
                                className="px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl border border-blue-200 transition-colors flex items-center space-x-1"
                                title="Vérifier le statut réel auprès de FedaPay API"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Vérifier FedaPay</span>
                              </button>
                              {isCompleted ? (
                                <button
                                  onClick={() => handleUpdateVoteStatus(v, 'cancelled')}
                                  className="px-3 py-1.5 text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 rounded-xl border border-red-200 transition-colors flex items-center space-x-1"
                                  title="Annuler ce vote et déduire des points du candidat"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Annuler Vote</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleUpdateVoteStatus(v, 'completed')}
                                  className="px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition-colors flex items-center space-x-1"
                                  title="Valider manuellement le paiement et créditer le candidat"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Forcer Validation</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteVoteRecord(v.id)}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                title="Supprimer la ligne de transaction"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'candidates' && (
        <div className="space-y-12">
          {editingCandidate ? (
            /* Program & Edit Candidate Form */
            <div className="p-8 bg-pink-50 border border-pink-100 rounded-3xl max-w-3xl mx-auto shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center space-x-2">
                  <EditIcon className="w-6 h-6 text-pink-600" />
                  <h2 className="text-xl font-bold text-gray-900">Programmer & Modifier le Candidat</h2>
                </div>
                <button 
                  onClick={() => setEditingCandidate(null)}
                  className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-xs rounded-full uppercase tracking-wider transition-all"
                >
                  Annuler
                </button>
              </div>

              <form className="space-y-4" onSubmit={handleSaveEditedCandidate}>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom Complet</label>
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-4 py-2 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                      required 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                    <select 
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full px-4 py-2 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-medium text-gray-900"
                    >
                      {Array.from(new Set([...candidateCategories, editCategory].filter(Boolean))).map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email de Connexion</label>
                    <input 
                      type="email" 
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full px-4 py-2 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                      required 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Objectif de Votes (Seuil d'éligibilité)</label>
                    <input 
                      type="number" 
                      value={editVoteGoal}
                      onChange={(e) => setEditVoteGoal(Number(e.target.value))}
                      className="w-full px-4 py-2 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold"
                      required 
                    />
                  </div>
                </div>

                {/* Manual Vote & Eligibility Attribution Control Box */}
                <div className="p-5 bg-white border-2 border-pink-200 rounded-2xl space-y-4 shadow-sm">
                  <div className="flex items-center space-x-2 border-b border-pink-100 pb-3">
                    <BarChart3 className="w-5 h-5 text-pink-600" />
                    <div>
                      <h3 className="font-extrabold text-gray-900 text-sm">Attribution Manuelle des Votes & Éligibilité</h3>
                      <p className="text-xs text-gray-500">Ajustez manuellement le nombre de votes éligibles attribués à ce candidat</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Nombre de Votes Attribués Manuellement</label>
                      <input 
                        type="number" 
                        min="0"
                        value={editVoteCount}
                        onChange={(e) => setEditVoteCount(Math.max(0, Number(e.target.value)))}
                        className="w-full px-4 py-2.5 bg-pink-50/50 font-black text-lg text-pink-600 rounded-xl border border-pink-200 focus:ring-2 focus:ring-pink-500 outline-none"
                        required 
                      />
                      <p className="text-[11px] text-gray-400 mt-1">Vous pouvez modifier directement le total des votes éligibles.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Limite des Votes Requis (Objectif)</label>
                      <input 
                        type="number" 
                        min="1"
                        value={editVoteGoal}
                        onChange={(e) => setEditVoteGoal(Math.max(1, Number(e.target.value)))}
                        className="w-full px-4 py-2.5 bg-gray-50 font-black text-lg text-gray-900 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                        required 
                      />
                      <p className="text-[11px] text-gray-400 mt-1">Nombre total de votes nécessaires pour l'éligibilité.</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="block text-xs font-bold text-gray-700">Statut d'Éligibilité Manuel :</span>
                      <span className="text-xs text-gray-400">Forcer le statut éligible ou non-éligible</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setEditIsEligible(true)}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 border",
                          editIsEligible 
                            ? "bg-green-600 text-white border-green-600 shadow-sm" 
                            : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                        )}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Éligible (Prix d'Or)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditIsEligible(false)}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 border",
                          !editIsEligible 
                            ? "bg-red-600 text-white border-red-600 shadow-sm" 
                            : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                        )}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Non Éligible</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditIsEligible(editVoteCount >= editVoteGoal)}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-pink-50 text-pink-600 border border-pink-200 hover:bg-pink-100 transition-all"
                        title="Calculer automatiquement selon la formule : Votes >= Objectif"
                      >
                        🔄 Recalculer Auto
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Photo du Candidat</label>
                  <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-white border border-gray-100 rounded-2xl">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-50 border border-gray-200 shrink-0 flex items-center justify-center">
                      {editPhotoUrl ? (
                        <img src={editPhotoUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <Users className="w-8 h-8 text-gray-300" />
                      )}
                    </div>
                    <div className="flex-1 w-full space-y-2">
                      <div className="flex items-center gap-2">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleEditCandidatePhotoUpload}
                          className="hidden"
                          id="edit-cand-photo-upload"
                        />
                        <label 
                          htmlFor="edit-cand-photo-upload"
                          className="px-4 py-2 bg-pink-50 hover:bg-pink-100 text-pink-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                        >
                          Téléverser une Photo (Max 800KB)
                        </label>
                      </div>
                      <p className="text-xs text-gray-400">Ou entrez une URL d'image ci-dessous :</p>
                      <input 
                        type="url" 
                        value={editPhotoUrl}
                        onChange={(e) => setEditPhotoUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-1.5 text-xs bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Court Biographie</label>
                  <textarea 
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2 bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none resize-none"
                    placeholder="Présentez le candidat en quelques phrases inspirantes..."
                  />
                </div>

                <div className="p-4 bg-white border border-pink-100 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">Activer la possibilité de voter</p>
                    <p className="text-xs text-gray-400">Si désactivé, le public verra un message d'attente et ne pourra pas voter.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditIsVotingActive(!editIsVotingActive)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all",
                      editIsVotingActive 
                        ? "bg-green-100 text-green-600 hover:bg-green-200" 
                        : "bg-red-100 text-red-600 hover:bg-red-200"
                    )}
                  >
                    {editIsVotingActive ? "Votes Ouverts" : "Votes Suspendus"}
                  </button>
                </div>

                <button type="submit" className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold hover:bg-pink-700 transition-all shadow-md">
                  Sauvegarder les modifications du Candidat
                </button>
              </form>
            </div>
          ) : (
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Add Candidate Form */}
              <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm h-fit lg:col-span-1">
                <div className="flex items-center space-x-3 mb-6">
                  <Plus className="w-6 h-6 text-pink-600" />
                  <h2 className="text-xl font-bold">Créer un Candidat</h2>
                </div>
                <form className="space-y-4" onSubmit={handleAddCandidate}>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom Complet</label>
                    <input 
                      type="text" 
                      value={candName}
                      onChange={(e) => setCandName(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                      placeholder="Ex: David Mensah"
                      required 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                    <select 
                      value={candCategory || candidateCategories[0] || 'Fashion'}
                      onChange={(e) => setCandCategory(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-medium text-gray-900 bg-white"
                    >
                      {candidateCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Votes Initiaux</label>
                      <input 
                        type="number" 
                        min="0"
                        value={candInitialVotes}
                        onChange={(e) => setCandInitialVotes(Math.max(0, Number(e.target.value)))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Objectif Votes</label>
                      <input 
                        type="number" 
                        min="1"
                        value={candVoteGoal}
                        onChange={(e) => setCandVoteGoal(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none font-bold" 
                        required 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input 
                      type="email" 
                      value={candEmail}
                      onChange={(e) => setCandEmail(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                      placeholder="Ex: david@fesmoda.com"
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Photo du Candidat</label>
                    <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-2xl">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center">
                        {candPhoto ? (
                          <img src={candPhoto} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <Users className="w-6 h-6 text-gray-300" />
                        )}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={handleCandidatePhotoUpload}
                            className="hidden"
                            id="cand-photo-upload"
                          />
                          <label 
                            htmlFor="cand-photo-upload"
                            className="px-3 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-pink-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                          >
                            Téléverser (Max 800KB)
                          </label>
                        </div>
                        <input 
                          type="url" 
                          value={candPhoto}
                          onChange={(e) => setCandPhoto(e.target.value)}
                          placeholder="Ou URL d'image"
                          className="w-full px-3 py-1.5 text-xs bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                  <button type="submit" className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold hover:bg-pink-700 transition-colors shadow-sm">
                    Ajouter le candidat
                  </button>
                </form>
              </div>

              {/* Table list */}
              <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm lg:col-span-2">
                <div className="flex items-center space-x-3 mb-6">
                  <Users className="w-6 h-6 text-pink-600" />
                  <h2 className="text-xl font-bold">Tableau de bord de tous les candidats</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-pink-50">
                        <th className="text-left py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Candidat</th>
                        <th className="text-left py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Votes / Limite</th>
                        <th className="text-left py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Éligibilité</th>
                        <th className="text-left py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Statut</th>
                        <th className="text-right py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50">
                      {candidates.map((c) => {
                        const goal = c.voteGoal || globalVoteGoal || 2000;
                        const isVotingClosed = c.isVotingActive === false;
                        const isEligible = c.isEligible ?? (c.voteCount >= goal);

                        return (
                          <tr key={c.id} className="hover:bg-pink-50/30 transition-colors">
                            <td className="py-4">
                              <div className="flex items-center space-x-3">
                                <img src={c.photoUrl} className="w-10 h-10 rounded-full object-cover border border-gray-100" referrerPolicy="no-referrer" />
                                <div>
                                  <p className="font-bold text-gray-900">{c.name}</p>
                                  <p className="text-xs text-pink-600 font-bold uppercase tracking-wider">{c.category}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4">
                              <span className="font-black text-pink-600 text-base block">{c.voteCount}</span>
                              <span className="text-[10px] text-gray-400 font-medium">Limite : {goal} votes</span>
                            </td>
                            <td className="py-4">
                              {isEligible ? (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Éligible</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-100 text-gray-600 border border-gray-200">
                                  <span>Non Éligible</span>
                                </span>
                              )}
                            </td>
                            <td className="py-4">
                              <select 
                                value={c.status || 'pending'}
                                onChange={(e) => handleUpdateStatus(c.id, e.target.value)}
                                className="text-xs font-bold px-2 py-1 rounded-lg border border-pink-100 bg-white outline-none focus:ring-1 focus:ring-pink-500"
                              >
                                <option value="pending">En attente</option>
                                <option value="active">Actif</option>
                                <option value="elite">Elite</option>
                                <option value="disqualified">Disqualifié</option>
                              </select>
                            </td>
                            <td className="py-4 text-right space-x-1">
                              <button
                                onClick={() => handleOpenQuickModal(c)}
                                className="px-2.5 py-1 text-xs font-bold bg-pink-50 text-pink-600 hover:bg-pink-100 border border-pink-200 rounded-xl transition-colors inline-flex items-center space-x-1"
                                title="Attribution rapide des votes et de l'éligibilité"
                              >
                                <BarChart3 className="w-3.5 h-3.5" />
                                <span>Attribuer</span>
                              </button>
                              <button 
                                onClick={() => handleEditClick(c)}
                                className="p-2 text-gray-400 hover:text-pink-600 transition-colors inline-block"
                                title="Modifier / Programmer"
                              >
                                <EditIcon className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteCandidate(c.id)}
                                className="p-2 text-gray-400 hover:text-red-500 transition-colors inline-block"
                                title="Supprimer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Vote & Eligibility Attribution Modal */}
      {quickCandidateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 border border-pink-100"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-pink-200 shrink-0">
                  <img src={quickCandidateModal.photoUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-lg">{quickCandidateModal.name}</h3>
                  <p className="text-xs text-pink-600 font-bold uppercase tracking-wider">{quickCandidateModal.category}</p>
                </div>
              </div>
              <button 
                onClick={() => setQuickCandidateModal(null)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre de Votes Attribués</label>
                <div className="flex items-center space-x-2">
                  <input 
                    type="number" 
                    min="0"
                    value={quickVotes}
                    onChange={(e) => setQuickVotes(Math.max(0, Number(e.target.value)))}
                    className="w-full px-4 py-3 bg-pink-50/50 font-black text-2xl text-pink-600 rounded-2xl border border-pink-200 focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                </div>
                {/* Shortcut addition buttons */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-gray-400 self-center mr-1">Raccourcis :</span>
                  {[+10, +50, +100, +500, +1000].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setQuickVotes(prev => prev + val)}
                      className="px-2.5 py-1 bg-pink-50 hover:bg-pink-100 text-pink-600 font-bold text-xs rounded-lg border border-pink-200 transition-colors"
                    >
                      +{val}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setQuickVotes(0)}
                    className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs rounded-lg transition-colors"
                  >
                    Reset (0)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Limite Requise d'Éligibilité (Goal)</label>
                <input 
                  type="number" 
                  min="1"
                  value={quickGoal}
                  onChange={(e) => setQuickGoal(Math.max(1, Number(e.target.value)))}
                  className="w-full px-4 py-2.5 bg-gray-50 font-black text-lg text-gray-900 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-700">Statut d'Éligibilité :</span>
                  <span className={cn(
                    "text-xs font-black px-2.5 py-1 rounded-full uppercase",
                    quickEligible ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-600"
                  )}>
                    {quickEligible ? "Éligible (Prix d'Or)" : "Non Éligible"}
                  </span>
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuickEligible(true)}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-xl border transition-all",
                      quickEligible ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-gray-600 border-gray-200"
                    )}
                  >
                    Marquer Éligible
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickEligible(false)}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-xl border transition-all",
                      !quickEligible ? "bg-red-600 text-white border-red-600" : "bg-white text-gray-600 border-gray-200"
                    )}
                  >
                    Marquer Non Éligible
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickEligible(quickVotes >= quickGoal)}
                    className="px-3 py-2 text-xs font-bold bg-pink-100 text-pink-700 rounded-xl hover:bg-pink-200"
                    title="Calculer automatiquement : Votes >= Limite"
                  >
                    Auto
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button 
                type="button"
                onClick={() => setQuickCandidateModal(null)}
                className="px-5 py-2.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl"
              >
                Annuler
              </button>
              <button 
                type="button"
                onClick={handleSaveQuickAttribution}
                className="px-6 py-2.5 text-xs font-bold bg-pink-600 hover:bg-pink-700 text-white rounded-xl shadow-md"
              >
                Enregistrer l'Attribution
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Selective Purge Modal */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl space-y-6 border border-red-100"
          >
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-lg">Purge Sélective des Données Démo</h3>
                  <p className="text-xs text-gray-500">Cochez les catégories d'informations à supprimer</p>
                </div>
              </div>
              <button 
                onClick={() => setIsPurgeModalOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2">
              {[
                { id: 'candidates', label: 'Candidats enregistrés', count: candidates.length, desc: 'Supprime tous les profils de candidats' },
                { id: 'votes', label: 'Historique des Votes', count: votes.length, desc: 'Efface les transactions et remet les comptes à zéro' },
                { id: 'blogs', label: 'Publications & Articles de Blog', count: blogs.length, desc: 'Supprime toutes les actualités publiées' },
                { id: 'prizes', label: 'Prix & Récompenses', count: prizes.length, desc: 'Efface la liste des prix officiels' },
                { id: 'partners', label: 'Nos Partenaires', count: partners.length, desc: 'Supprime les entreprises partenaires configurées' },
                { id: 'contacts', label: 'Messages de Contact reçus', count: contacts.length, desc: 'Efface les messages de la boîte de réception' },
                { id: 'partnerRequests', label: 'Demandes de Partenariat', count: partnerRequests.length, desc: 'Efface l\'historique des demandes reçues' },
                { id: 'withdrawals', label: 'Historique des Retraits', count: withdrawals.length, desc: 'Efface les demandes de décaissement financières' },
              ].map((item) => (
                <label key={item.id} className="flex items-start space-x-3 p-3 rounded-2xl bg-gray-50 border border-gray-200 hover:bg-pink-50/40 cursor-pointer transition-colors">
                  <input 
                    type="checkbox"
                    checked={(purgeTargets as any)[item.id]}
                    onChange={(e) => setPurgeTargets({ ...purgeTargets, [item.id]: e.target.checked })}
                    className="mt-1 w-4 h-4 text-red-600 rounded focus:ring-red-500"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-900 text-sm">{item.label}</span>
                      <span className="text-xs font-black text-pink-600 bg-pink-100 px-2 py-0.5 rounded-full">{item.count} élément(s)</span>
                    </div>
                    <p className="text-xs text-gray-500">{item.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center space-x-2 text-xs text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>Attention : La suppression des éléments cochés est définitive et irréversible.</span>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
              <button 
                type="button"
                onClick={() => {
                  const allChecked = Object.values(purgeTargets).every(Boolean);
                  const newT = {
                    candidates: !allChecked,
                    votes: !allChecked,
                    blogs: !allChecked,
                    prizes: !allChecked,
                    partners: !allChecked,
                    contacts: !allChecked,
                    partnerRequests: !allChecked,
                    withdrawals: !allChecked,
                  };
                  setPurgeTargets(newT);
                }}
                className="text-xs font-bold text-gray-500 hover:text-gray-800 underline"
              >
                Tout cocher / Tout décocher
              </button>

              <div className="flex items-center space-x-3">
                <button 
                  type="button"
                  onClick={() => setIsPurgeModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl"
                >
                  Annuler
                </button>
                <button 
                  type="button"
                  onClick={() => handlePurgeSelectedData(false)}
                  disabled={isPurging || !Object.values(purgeTargets).some(Boolean)}
                  className="px-5 py-2.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-md disabled:opacity-50"
                >
                  {isPurging ? 'Suppression...' : 'Supprimer les éléments cochés'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {activeTab === 'blogs' && (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create or Edit Blog Form */}
          {editingBlog ? (
            <div className="p-8 bg-white rounded-3xl border border-pink-200 shadow-lg h-fit lg:col-span-1">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <EditIcon className="w-6 h-6 text-pink-600" />
                  <h2 className="text-xl font-bold">Modifier la Publication</h2>
                </div>
                <button 
                  onClick={() => setEditingBlog(null)} 
                  className="text-xs text-gray-400 hover:text-gray-600 font-bold"
                >
                  Annuler
                </button>
              </div>
              <form className="space-y-4" onSubmit={handleSaveEditedBlog}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Titre de l'Actualité</label>
                  <input 
                    type="text" 
                    value={editBlogTitle}
                    onChange={(e) => setEditBlogTitle(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Auteur</label>
                  <input 
                    type="text" 
                    value={editBlogAuthor}
                    onChange={(e) => setEditBlogAuthor(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image de l'Actualité</label>
                  <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-2xl">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center">
                      {editBlogImage ? (
                        <img src={editBlogImage} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <BookOpen className="w-6 h-6 text-gray-300" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleEditBlogImageUpload}
                          className="hidden"
                          id="edit-blog-image-upload"
                        />
                        <label 
                          htmlFor="edit-blog-image-upload"
                          className="px-3 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-pink-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                        >
                          Téléverser (Max 1MB)
                        </label>
                      </div>
                      <input 
                        type="url" 
                        value={editBlogImage}
                        onChange={(e) => setEditBlogImage(e.target.value)}
                        placeholder="Ou URL d'image"
                        className="w-full px-3 py-1.5 text-xs bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contenu de la Publication</label>
                  <textarea 
                    value={editBlogContent}
                    onChange={(e) => setEditBlogContent(e.target.value)}
                    rows={6}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none resize-none" 
                    required 
                  />
                </div>
                <button type="submit" className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold hover:bg-pink-700 transition-colors shadow-sm">
                  Enregistrer les modifications
                </button>
              </form>
            </div>
          ) : (
            <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm h-fit lg:col-span-1">
              <div className="flex items-center space-x-3 mb-6">
                <Plus className="w-6 h-6 text-pink-600" />
                <h2 className="text-xl font-bold">Publier un Actualité / Blog</h2>
              </div>
              <form className="space-y-4" onSubmit={handleAddBlog}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Titre de l'Actualité</label>
                  <input 
                    type="text" 
                    value={blogTitle}
                    onChange={(e) => setBlogTitle(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                    placeholder="Ex: Grand défilé FESMODA 2026 à Cotonou"
                    required 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Auteur</label>
                  <input 
                    type="text" 
                    value={blogAuthor}
                    onChange={(e) => setBlogAuthor(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                    placeholder="Ex: Comité d'Organisation"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image de l'Actualité / Publication</label>
                  <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-2xl">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center">
                      {blogImage ? (
                        <img src={blogImage} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <BookOpen className="w-6 h-6 text-gray-300" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleBlogImageUpload}
                          className="hidden"
                          id="blog-image-upload"
                        />
                        <label 
                          htmlFor="blog-image-upload"
                          className="px-3 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-pink-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                        >
                          Téléverser (Max 1MB)
                        </label>
                      </div>
                      <input 
                        type="url" 
                        value={blogImage}
                        onChange={(e) => setBlogImage(e.target.value)}
                        placeholder="Ou URL d'image"
                        className="w-full px-3 py-1.5 text-xs bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contenu de la Publication</label>
                  <textarea 
                    value={blogContent}
                    onChange={(e) => setBlogContent(e.target.value)}
                    rows={6}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none resize-none" 
                    placeholder="Écrivez votre article d'actualité ici..."
                    required 
                  />
                </div>
                <button type="submit" className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold hover:bg-pink-700 transition-colors shadow-sm">
                  Publier l'actualité
                </button>
              </form>
            </div>
          )}

          {/* Published Articles List */}
          <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm lg:col-span-2">
            <div className="flex items-center space-x-3 mb-6">
              <BookOpen className="w-6 h-6 text-pink-600" />
              <h2 className="text-xl font-bold">Articles et actualités publiés</h2>
            </div>
            
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {blogs.length === 0 ? (
                <div className="text-center py-12 text-gray-400 italic">Aucune actualité publiée. Utilisez le formulaire pour commencer.</div>
              ) : (
                blogs.map((b) => (
                  <div key={b.id} className="flex items-start justify-between p-4 rounded-2xl bg-gray-50 border border-gray-100 group">
                    <div className="flex space-x-4">
                      <img 
                        src={b.image} 
                        alt={b.title} 
                        className="w-20 h-20 rounded-xl object-cover border border-gray-200" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="space-y-1">
                        <span className="text-[10px] text-pink-600 font-bold uppercase tracking-wider">{b.date}</span>
                        <h4 className="font-bold text-gray-900 line-clamp-1">{b.title}</h4>
                        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{b.content}</p>
                        <p className="text-[10px] text-gray-400">Par: <span className="font-medium text-gray-600">{b.author}</span></p>
                      </div>
                    </div>
                    <div className="flex space-x-1 shrink-0">
                      <button 
                        onClick={() => handleEditBlogClick(b)}
                        className="p-2 text-gray-400 hover:text-pink-600 transition-colors"
                        title="Modifier la publication"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteBlog(b.id)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        title="Supprimer la publication"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Prizes Tab */}
      {activeTab === 'prizes' && (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create or Edit Prize Form */}
          <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm h-fit lg:col-span-1">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                {editingPrize ? <EditIcon className="w-6 h-6 text-pink-600" /> : <Plus className="w-6 h-6 text-pink-600" />}
                <h2 className="text-xl font-bold">{editingPrize ? "Modifier le Prix" : "Ajouter un Prix"}</h2>
              </div>
              {editingPrize && (
                <button 
                  onClick={() => setEditingPrize(null)} 
                  className="text-xs text-gray-400 hover:text-gray-600 font-bold"
                >
                  Annuler
                </button>
              )}
            </div>
            <form className="space-y-4" onSubmit={editingPrize ? handleSaveEditedPrize : handleAddPrize}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Titre du Prix</label>
                <input 
                  type="text" 
                  value={editingPrize ? editPrizeTitle : prizeTitle}
                  onChange={(e) => editingPrize ? setEditPrizeTitle(e.target.value) : setPrizeTitle(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                  placeholder="Ex: Trophée d'Or FESMODA + 1.000.000 FCFA"
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description / Détails</label>
                <textarea 
                  value={editingPrize ? editPrizeDescription : prizeDescription}
                  onChange={(e) => editingPrize ? setEditPrizeDescription(e.target.value) : setPrizeDescription(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none resize-none" 
                  placeholder="Détails du lot, de la bourse d'études ou de la formation..."
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ordre d'affichage</label>
                <input 
                  type="number" 
                  value={editingPrize ? editPrizeOrder : prizeOrder}
                  onChange={(e) => editingPrize ? setEditPrizeOrder(Number(e.target.value)) : setPrizeOrder(Number(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                  placeholder="Ex: 1"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Photo / Image du Prix</label>
                <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-2xl">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center">
                    {(editingPrize ? editPrizeImage : prizeImage) ? (
                      <img src={editingPrize ? editPrizeImage : prizeImage} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Award className="w-6 h-6 text-gray-300" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={editingPrize ? handleEditPrizeImageUpload : handlePrizeImageUpload}
                        className="hidden"
                        id="prize-image-upload"
                      />
                      <label 
                        htmlFor="prize-image-upload"
                        className="px-3 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-pink-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                      >
                        Téléverser (Max 1MB)
                      </label>
                    </div>
                    <input 
                      type="url" 
                      value={editingPrize ? editPrizeImage : prizeImage}
                      onChange={(e) => editingPrize ? setEditPrizeImage(e.target.value) : setPrizeImage(e.target.value)}
                      placeholder="Ou URL d'image"
                      className="w-full px-3 py-1.5 text-xs bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                  </div>
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold hover:bg-pink-700 transition-colors shadow-sm">
                {editingPrize ? "Enregistrer les modifications" : "Publier le prix"}
              </button>
            </form>
          </div>

          {/* Prizes List */}
          <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm lg:col-span-2">
            <div className="flex items-center space-x-3 mb-6">
              <Award className="w-6 h-6 text-pink-600" />
              <h2 className="text-xl font-bold">Prix à gagner configurés ({prizes.length})</h2>
            </div>
            
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {prizes.length === 0 ? (
                <div className="text-center py-12 text-gray-400 italic">Aucun prix configuré pour cette édition. Utilisez le formulaire pour commencer.</div>
              ) : (
                prizes.map((p) => (
                  <div key={p.id} className="flex items-start justify-between p-4 rounded-2xl bg-gray-50 border border-gray-100 group">
                    <div className="flex space-x-4">
                      <img 
                        src={p.image} 
                        alt={p.title} 
                        className="w-20 h-20 rounded-xl object-cover border border-gray-200 bg-white shadow-sm" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="space-y-1">
                        <span className="text-[10px] text-pink-600 font-bold uppercase tracking-wider">Ordre: {p.order}</span>
                        <h4 className="font-bold text-gray-900 line-clamp-1">{p.title}</h4>
                        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{p.description}</p>
                      </div>
                    </div>
                    <div className="flex space-x-1 shrink-0">
                      <button 
                        onClick={() => handleEditPrizeClick(p)}
                        className="p-2 text-gray-400 hover:text-pink-600 transition-colors"
                        title="Modifier le prix"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeletePrize(p.id)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors animate-pulse"
                        title="Supprimer le prix"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Partners Tab */}
      {activeTab === 'partners' && (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Create or Edit Partner Form */}
          <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm h-fit lg:col-span-1">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                {editingPartner ? <EditIcon className="w-6 h-6 text-pink-600" /> : <Plus className="w-6 h-6 text-pink-600" />}
                <h2 className="text-xl font-bold">{editingPartner ? "Modifier le Partenaire" : "Ajouter un Partenaire"}</h2>
              </div>
              {editingPartner && (
                <button 
                  onClick={() => setEditingPartner(null)} 
                  className="text-xs text-gray-400 hover:text-gray-600 font-bold"
                >
                  Annuler
                </button>
              )}
            </div>
            <form className="space-y-4" onSubmit={editingPartner ? handleSaveEditedPartner : handleAddPartner}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du Partenaire / Entreprise</label>
                <input 
                  type="text" 
                  value={editingPartner ? editPartnerName : partnerName}
                  onChange={(e) => editingPartner ? setEditPartnerName(e.target.value) : setPartnerName(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                  placeholder="Ex: Ministère du Tourisme et de la Culture"
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                <select 
                  value={editingPartner ? editPartnerCategory : partnerCategory}
                  onChange={(e) => editingPartner ? setEditPartnerCategory(e.target.value as any) : setPartnerCategory(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none bg-white"
                >
                  <option value="platinum">Platinum / Platine</option>
                  <option value="gold">Gold / Or</option>
                  <option value="silver">Silver / Argent</option>
                  <option value="media">Média Partner</option>
                  <option value="other">Autre</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lien du site Web (Optionnel)</label>
                <input 
                  type="url" 
                  value={editingPartner ? editPartnerWebsite : partnerWebsite}
                  onChange={(e) => editingPartner ? setEditPartnerWebsite(e.target.value) : setPartnerWebsite(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none" 
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Logo du Partenaire</label>
                <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-200 rounded-2xl">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center">
                    {(editingPartner ? editPartnerLogo : partnerLogo) ? (
                      <img src={editingPartner ? editPartnerLogo : partnerLogo} className="w-full h-full object-contain p-2" referrerPolicy="no-referrer" />
                    ) : (
                      <Handshake className="w-6 h-6 text-gray-300" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={editingPartner ? handleEditPartnerLogoUpload : handlePartnerLogoUpload}
                        className="hidden"
                        id="partner-logo-upload"
                      />
                      <label 
                        htmlFor="partner-logo-upload"
                        className="px-3 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-pink-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                      >
                        Téléverser (Max 1MB)
                      </label>
                    </div>
                    <input 
                      type="url" 
                      value={editingPartner ? editPartnerLogo : partnerLogo}
                      onChange={(e) => editingPartner ? setEditPartnerLogo(e.target.value) : setPartnerLogo(e.target.value)}
                      placeholder="Ou URL de l'image"
                      className="w-full px-3 py-1.5 text-xs bg-white rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                  </div>
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold hover:bg-pink-700 transition-colors shadow-sm">
                {editingPartner ? "Enregistrer les modifications" : "Publier le partenaire"}
              </button>
            </form>
          </div>

          {/* Partners List */}
          <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm lg:col-span-2">
            <div className="flex items-center space-x-3 mb-6">
              <Handshake className="w-6 h-6 text-pink-600" />
              <h2 className="text-xl font-bold">Nos Partenaires configurés ({partners.length})</h2>
            </div>
            
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {partners.length === 0 ? (
                <div className="text-center py-12 text-gray-400 italic">Aucun partenaire enregistré. Utilisez le formulaire pour commencer.</div>
              ) : (
                partners.map((p) => (
                  <div key={p.id} className="flex items-start justify-between p-4 rounded-2xl bg-gray-50 border border-gray-100 group">
                    <div className="flex space-x-4">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 flex items-center justify-center p-2">
                        <img 
                          src={p.logo || "https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=800&q=80"} 
                          alt={p.name} 
                          className="max-h-full max-w-full object-contain" 
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-pink-600 font-bold uppercase tracking-wider bg-pink-50 px-2.5 py-0.5 rounded-full">{p.category}</span>
                        <h4 className="font-bold text-gray-900 mt-1">{p.name}</h4>
                        {p.websiteUrl && <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">{p.websiteUrl}</a>}
                      </div>
                    </div>
                    <div className="flex space-x-1 shrink-0">
                      <button 
                        onClick={() => handleEditPartnerClick(p)}
                        className="p-2 text-gray-400 hover:text-pink-600 transition-colors"
                        title="Modifier le partenaire"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeletePartner(p.id)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        title="Supprimer le partenaire"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Messages received tab content */}
      {activeTab === 'messages' && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8 animate-fade-in"
        >
          <div className="flex justify-between items-center pb-4 border-b border-pink-100">
            <div>
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Messages Reçus</h2>
              <p className="text-gray-500 text-sm mt-1">Gérez les questions et retours envoyés par le formulaire de contact.</p>
            </div>
            <span className="bg-pink-100 text-pink-700 font-bold px-4 py-1.5 rounded-full text-xs uppercase tracking-wider">
              {contacts.length} Message(s) au total
            </span>
          </div>

          {contacts.length === 0 ? (
            <div className="text-center py-20 bg-pink-50/20 rounded-[2.5rem] border border-dashed border-pink-200">
              <Mail className="w-12 h-12 text-pink-300 mx-auto mb-4" />
              <p className="text-gray-500 font-bold">Aucun message reçu pour le moment.</p>
              <p className="text-gray-400 text-sm mt-1">Les messages du formulaire de contact s'afficheront ici en temps réel.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {contacts.map((msg) => (
                <div 
                  key={msg.id} 
                  className={cn(
                    "p-6 rounded-[2rem] border transition-all relative overflow-hidden",
                    !msg.read 
                      ? "bg-white border-pink-200 shadow-md ring-1 ring-pink-100" 
                      : "bg-gray-50/70 border-gray-150 text-gray-700 opacity-80 hover:opacity-100"
                  )}
                >
                  {/* Unread indicator bar */}
                  {!msg.read && (
                    <div className="absolute top-0 left-0 h-full w-1.5 bg-pink-600"></div>
                  )}

                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-black text-lg text-gray-900">{msg.name}</h3>
                        <span className="text-xs text-gray-400 font-mono">({msg.email})</span>
                        {!msg.read && (
                          <span className="bg-pink-100 text-pink-700 text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider">
                            Nouveau
                          </span>
                        )}
                      </div>
                      
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-pink-600 bg-pink-50 px-2.5 py-1 rounded-md">
                          Sujet: {msg.subject}
                        </span>
                      </div>

                      <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap pt-2 border-t border-gray-100/60 mt-2">
                        {msg.message}
                      </p>

                      <div className="text-[10px] text-gray-400 font-mono pt-2">
                        Reçu le : {new Date(msg.createdAt).toLocaleString('fr-FR')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-start">
                      <button
                        onClick={() => handleMarkMessageAsRead(msg.id, !msg.read)}
                        className={cn(
                          "px-4 py-2 rounded-xl font-bold text-xs transition-colors border",
                          msg.read 
                            ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-600" 
                            : "bg-pink-600 hover:bg-pink-700 text-white border-pink-600"
                        )}
                        title={msg.read ? "Marquer comme non lu" : "Marquer comme lu"}
                      >
                        {msg.read ? "Marquer non lu" : "Marquer lu"}
                      </button>
                      <button
                        onClick={() => handleDeleteMessage(msg.id)}
                        className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100"
                        title="Supprimer le message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Partnership requests tab content */}
      {activeTab === 'requests' && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8 animate-fade-in"
        >
          <div className="flex justify-between items-center pb-4 border-b border-pink-100">
            <div>
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Demandes de Partenariat</h2>
              <p className="text-gray-500 text-sm mt-1">Traitez les propositions de collaboration et de sponsoring.</p>
            </div>
            <span className="bg-pink-100 text-pink-700 font-bold px-4 py-1.5 rounded-full text-xs uppercase tracking-wider">
              {partnerRequests.length} Demande(s) au total
            </span>
          </div>

          {partnerRequests.length === 0 ? (
            <div className="text-center py-20 bg-pink-50/20 rounded-[2.5rem] border border-dashed border-pink-200">
              <Handshake className="w-12 h-12 text-pink-300 mx-auto mb-4" />
              <p className="text-gray-500 font-bold">Aucune demande reçue pour le moment.</p>
              <p className="text-gray-400 text-sm mt-1">Les demandes de partenariat soumises en ligne apparaîtront ici.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {partnerRequests.map((req) => (
                <div 
                  key={req.id} 
                  className={cn(
                    "p-8 rounded-[2.5rem] border transition-all relative overflow-hidden bg-white shadow-sm",
                    req.status === 'pending' ? "border-amber-200 ring-1 ring-amber-50" :
                    req.status === 'approved' ? "border-green-200 bg-green-50/10" : "border-gray-200 bg-gray-50/50 opacity-75 hover:opacity-100"
                  )}
                >
                  {/* Status Indicator Tag */}
                  <div className="absolute top-6 right-6 flex items-center gap-2">
                    {req.status === 'pending' && (
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                        En Attente
                      </span>
                    )}
                    {req.status === 'approved' && (
                      <span className="bg-green-100 text-green-800 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                        Approuvée
                      </span>
                    )}
                    {req.status === 'declined' && (
                      <span className="bg-red-100 text-red-800 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                        Refusée
                      </span>
                    )}
                  </div>

                  <div className="space-y-4">
                    {/* Header */}
                    <div>
                      <h3 className="text-xl font-black text-gray-950 uppercase tracking-tight">{req.companyName}</h3>
                      <p className="text-sm text-pink-600 font-bold mt-1">
                        Catégorie souhaitée : <span className="uppercase">{req.category === 'platinum' ? 'Platine' : req.category === 'gold' ? 'Or' : req.category === 'silver' ? 'Argent' : req.category === 'media' ? 'Média' : 'Autre'}</span>
                      </p>
                    </div>

                    {/* Contact Details Grid */}
                    <div className="grid sm:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 text-sm">
                      <div>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Contact Principal</p>
                        <p className="font-bold text-gray-800 mt-0.5">{req.contactName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Email</p>
                        <a href={`mailto:${req.email}`} className="font-bold text-pink-600 hover:underline mt-0.5 block">{req.email}</a>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Téléphone</p>
                        <a href={`tel:${req.phone}`} className="font-bold text-gray-800 hover:underline mt-0.5 block">{req.phone}</a>
                      </div>
                    </div>

                    {/* Message Body */}
                    <div className="space-y-1">
                      <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Proposition / Message</p>
                      <p className="text-gray-700 text-sm leading-relaxed bg-pink-50/10 p-5 rounded-2xl border border-pink-50/50 whitespace-pre-wrap">
                        {req.message}
                      </p>
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                      <span className="text-[10px] text-gray-400 font-mono">
                        Soumise le : {new Date(req.createdAt).toLocaleString('fr-FR')}
                      </span>

                      <div className="flex items-center gap-2">
                        {req.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleMarkRequestStatus(req.id, 'approved', req)}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl transition-colors shadow-sm"
                            >
                              Approuver & Ajouter
                            </button>
                            <button
                              onClick={() => handleMarkRequestStatus(req.id, 'declined', req)}
                              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs rounded-xl transition-colors border border-gray-200"
                            >
                              Refuser
                            </button>
                          </>
                        )}
                        {req.status !== 'pending' && (
                          <span className="text-xs text-gray-400 italic">
                            Statut traité
                          </span>
                        )}
                        <button
                          onClick={() => handleDeletePartnerRequest(req.id)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          title="Supprimer la demande"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}
        </main>
      </div>
    </div>
  );
};

const ProfileSettings = ({ user }: { user: UserProfile | null }) => {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSaving, setIsSaving] = useState(false);

  if (!user) return <div className="pt-32 text-center">Veuillez vous connecter.</div>;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { // 500KB limit for base64 in Firestore
        alert("L'image est trop grande (max 500KB).");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoURL(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        displayName,
        photoURL,
        bio
      });

      // If candidate, also update candidate document
      if (user.candidateId) {
        const candidateRef = doc(db, 'candidates', user.candidateId);
        await updateDoc(candidateRef, {
          name: displayName,
          photoUrl: photoURL,
          bio
        });
      }
      alert('Profil mis à jour avec succès !');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="pt-32 pb-20 px-4 max-w-2xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[2.5rem] border border-pink-100 p-10 shadow-2xl shadow-pink-100"
      >
        <div className="flex items-center space-x-4 mb-8">
          <div className="w-20 h-20 rounded-full bg-pink-100 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
            {photoURL ? (
              <img src={photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="w-10 h-10 text-pink-600" />
            )}
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-900">Paramètres du Profil</h1>
            <p className="text-gray-500">Gérez vos informations personnelles.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Nom d'affichage</label>
            <input 
              type="text" 
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-6 py-4 rounded-2xl border border-pink-50 bg-pink-50/30 focus:ring-2 focus:ring-pink-500 outline-none transition-all font-medium"
              placeholder="Votre nom complet"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Photo de Profil</label>
            <div className="flex items-center space-x-4">
              <input 
                type="file" 
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id="profile-pic-upload"
              />
              <label 
                htmlFor="profile-pic-upload"
                className="px-6 py-3 bg-white border border-pink-100 rounded-xl text-pink-600 font-bold text-sm cursor-pointer hover:bg-pink-50 transition-colors"
              >
                Choisir une image
              </label>
              <input 
                type="url" 
                value={photoURL.startsWith('data:') ? 'Image chargée' : photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                className="flex-1 px-6 py-3 rounded-xl border border-pink-50 bg-pink-50/30 focus:ring-2 focus:ring-pink-500 outline-none transition-all text-sm"
                placeholder="Ou collez une URL..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-widest">Bio (Courte description)</label>
            <textarea 
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              className="w-full px-6 py-4 rounded-2xl border border-pink-50 bg-pink-50/30 focus:ring-2 focus:ring-pink-500 outline-none transition-all font-medium resize-none"
              placeholder="Parlez-nous de vous..."
            />
          </div>

          <button 
            type="submit" 
            disabled={isSaving}
            className="w-full py-5 bg-pink-600 text-white rounded-2xl font-black text-lg hover:bg-pink-700 transition-all shadow-xl shadow-pink-200 disabled:opacity-50"
          >
            {isSaving ? 'Enregistrement...' : 'Sauvegarder les modifications'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const CandidateDashboard = ({ user, candidates }: { user: UserProfile | null, candidates: Candidate[] }) => {
  const candidate = candidates.find(c => c.id === user?.candidateId);
  const goal = 2000;
  const [copiedLink, setCopiedLink] = useState(false);
  
  if (!candidate) return <div className="pt-32 text-center">Aucun profil candidat lié.</div>;

  const progress = Math.min(100, (candidate.voteCount / goal) * 100);
  const voteUrl = `https://fesmoda.online/vote/${candidate.id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(voteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="pt-32 pb-20 px-4 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-12">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Mon Profil Candidat</h1>
          <p className="text-gray-500 mt-2">Suivez vos performances en temps réel.</p>
        </div>
        <button onClick={() => signOut(auth)} className="flex items-center space-x-2 text-red-500 font-medium hover:bg-red-50 px-4 py-2 rounded-xl transition-colors">
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl border border-pink-100 overflow-hidden shadow-sm sticky top-32">
            <img src={candidate.photoUrl} className="w-full aspect-square object-cover" referrerPolicy="no-referrer" />
            <div className="p-6 text-center">
              <h2 className="text-2xl font-bold text-gray-900">{candidate.name}</h2>
              <p className="text-pink-600 font-medium">{candidate.category}</p>
              
              <div className="flex items-center justify-center space-x-2 mt-3">
                <span className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                  candidate.voteCount >= goal ? "bg-green-100 text-green-600" : "bg-yellow-100 text-yellow-600"
                )}>
                  {candidate.voteCount >= goal ? 'Éligible' : 'En Progression'}
                </span>
                {candidate.status && candidate.status !== 'pending' && (
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                    candidate.status === 'elite' ? "bg-purple-100 text-purple-600" : 
                    candidate.status === 'disqualified' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                  )}>
                    {candidate.status}
                  </span>
                )}
              </div>

              <div className="mt-6 p-4 bg-pink-50 rounded-2xl">
                <p className="text-sm text-pink-600 font-medium uppercase tracking-wider">Votre Score Actuel</p>
                <p className="text-5xl font-black text-pink-600 mt-1">{candidate.voteCount}</p>
              </div>
              <div className="mt-4 flex items-center justify-center space-x-2 text-gray-500 text-sm">
                <Mail className="w-4 h-4" />
                <span>{candidate.email}</span>
              </div>

              <div className="mt-6 p-4 bg-gray-50 border border-pink-100 rounded-2xl text-left">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Lien officiel de vote</span>
                  <Share2 className="w-3.5 h-3.5 text-pink-600" />
                </p>
                <div className="flex items-center space-x-2 bg-white p-2 rounded-xl border border-gray-200">
                  <p className="text-xs font-mono font-bold text-pink-600 truncate flex-1">
                    fesmoda.online/vote/{candidate.id}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-lg shrink-0 flex items-center space-x-1 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedLink ? 'Copié !' : 'Copier'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-2 space-y-8">
           {/* Progress to PRIX d'OR */}
           <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <Trophy className="w-32 h-32 text-pink-600" />
              </div>
              <div className="flex items-center space-x-3 mb-6">
                <Award className="w-6 h-6 text-pink-600" />
                <h3 className="text-xl font-bold">Objectif : PRIX d'OR FESMODA</h3>
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-3xl font-black text-gray-900">{candidate.voteCount} <span className="text-lg font-normal text-gray-400">/ {goal} votes</span></p>
                    <div className="flex items-center space-x-2 mt-1">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        candidate.voteCount >= goal ? "bg-green-500 animate-pulse" : "bg-yellow-500"
                      )} />
                      <p className="text-sm text-gray-500">
                        {candidate.voteCount >= goal ? 'Éligible pour le PRIX d\'OR' : `Plus que ${Math.max(0, goal - candidate.voteCount)} votes pour l'éligibilité.`}
                      </p>
                    </div>
                  </div>
                  <p className="text-pink-600 font-bold text-xl">{Math.round(progress)}%</p>
                </div>
                
                <div className="h-4 w-full bg-gray-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-pink-500 to-pink-600 shadow-lg shadow-pink-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Statut</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">
                      {candidate.voteCount >= goal ? 'Éligible' : 'En progression'}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Niveau</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">
                      {candidate.voteCount >= goal ? 'Elite' : 'Candidat'}
                    </p>
                  </div>
                </div>
              </div>
           </div>

           <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm">
              <div className="flex items-center space-x-3 mb-6">
                <BarChart3 className="w-6 h-6 text-pink-600" />
                <h3 className="text-xl font-bold">Statistiques Détaillées</h3>
              </div>
              <div className="h-[200px] flex items-center justify-center text-gray-400 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                <div className="text-center">
                  <p className="font-medium">Analyse des votes</p>
                  <p className="text-xs mt-1">Les graphiques détaillés seront disponibles prochainement.</p>
                </div>
              </div>
           </div>

           <div className="p-8 bg-white rounded-3xl border border-pink-100 shadow-sm">
              <h3 className="text-xl font-bold mb-4">Biographie & Présentation</h3>
              <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{candidate.bio}</p>
           </div>
        </div>
      </div>
    </div>
  );
};

const CandidateProfile = ({ candidates, settings }: { candidates: Candidate[]; settings?: Settings | null }) => {
  const { id } = useParams<{ id: string }>();
  const candidate = candidates.find(c => c.id === id);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!candidate) return <div className="pt-32 text-center">Candidat non trouvé</div>;

  const sortedCandidatesByVotes = [...candidates].sort((a, b) => b.voteCount - a.voteCount);
  const rankIndex = sortedCandidatesByVotes.findIndex(c => c.id === candidate.id);
  const rank = rankIndex !== -1 ? rankIndex + 1 : 1;

  const showEligibilityBadge = settings?.showEligibilityBadge !== false;
  const useTopRankEligibility = settings?.useTopRankEligibility === true;
  const topRankCount = settings?.topRankCount || 3;
  const isTopRanked = useTopRankEligibility && rank <= topRankCount;
  const isGoalEnabled = settings?.isGoalEligibilityEnabled !== false;

  const targetGoal = candidate.voteGoal || settings?.voteGoal || 2000;
  const progress = Math.min(100, (candidate.voteCount / targetGoal) * 100);
  const remainingVotes = Math.max(0, targetGoal - candidate.voteCount);
  const shareUrl = `https://fesmoda.online/vote/${candidate.id}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="pt-32 pb-20 px-4 max-w-4xl mx-auto">
      <div className="grid md:grid-cols-2 gap-12">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="aspect-[3/4] rounded-[3rem] overflow-hidden shadow-2xl border-8 border-white relative"
        >
          <img src={candidate.photoUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          
          {rank <= 3 && (
            <div className={cn(
              "absolute top-4 left-4 px-4 py-1.5 rounded-full text-xs font-black shadow-lg flex items-center space-x-1.5 backdrop-blur-md text-white",
              rank === 1 ? "bg-amber-500/90 border border-amber-300" :
              rank === 2 ? "bg-slate-500/90 border border-slate-300" :
              "bg-amber-700/90 border border-amber-600"
            )}>
              <Trophy className="w-4 h-4" />
              <span>{rank === 1 ? "🥇 1er Rang (Leader)" : rank === 2 ? "🥈 2ème Rang" : "🥉 3ème Rang"}</span>
            </div>
          )}
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8"
        >
          <div>
            <div className="flex items-center space-x-3 mb-4 flex-wrap gap-2">
              <span className="px-4 py-1 bg-pink-100 text-pink-600 rounded-full text-xs font-black uppercase tracking-widest">
                {candidate.category}
              </span>
              
              {rank <= 3 && (
                <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-bold flex items-center space-x-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <span>Rang #{rank}</span>
                </span>
              )}

              {showEligibilityBadge && (candidate.isEligible || isTopRanked) && (
                <span className="flex items-center space-x-1 px-4 py-1 bg-green-100 text-green-600 rounded-full text-xs font-black uppercase tracking-widest border border-green-200">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Éligible</span>
                </span>
              )}
            </div>
            <h1 className="text-5xl font-black text-gray-900 leading-tight">{candidate.name}</h1>
          </div>

          {/* Goal or Ranking Progress Panel */}
          {isGoalEnabled ? (
            <div className="p-8 bg-pink-50 rounded-[2rem] border border-pink-100">
              <div className="flex justify-between items-end mb-4">
                <div>
                  <p className="text-sm font-bold text-pink-600 uppercase tracking-widest mb-1">Progression Éligibilité</p>
                  <p className="text-3xl font-black text-gray-900">{candidate.voteCount} <span className="text-lg font-normal text-gray-400">/ {targetGoal} votes</span></p>
                </div>
                <p className="text-2xl font-black text-pink-600">{Math.round(progress)}%</p>
              </div>
              <div className="h-3 w-full bg-white rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-pink-600"
                />
              </div>
              {showEligibilityBadge && (candidate.isEligible || isTopRanked) ? (
                <p className="mt-4 text-sm text-green-600 font-bold flex items-center">
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Objectif atteint ! Ce candidat est qualifié.
                </p>
              ) : (
                <p className="mt-4 text-sm text-gray-500">
                  Plus que {remainingVotes} vote{remainingVotes > 1 ? 's' : ''} pour atteindre l'éligibilité.
                </p>
              )}
            </div>
          ) : (
            <div className="p-8 bg-gradient-to-br from-pink-50 to-purple-50 rounded-[2rem] border border-pink-100 shadow-sm space-y-3">
              <div className="flex items-center space-x-3">
                <Trophy className="w-6 h-6 text-pink-600" />
                <div>
                  <p className="text-xs font-bold text-pink-600 uppercase tracking-widest">Statut du Classement Général</p>
                  <h3 className="text-lg font-bold text-gray-900">Mode Tendance Dynamique Actif</h3>
                </div>
              </div>
              <p className="text-xs text-gray-500">L'objectif fixe de votes est actuellement désactivé par l'administration. La qualification se fait en fonction du rang et de la dynamique de votes.</p>
              <div className="pt-2 border-t border-pink-100 flex items-center justify-between">
                <div>
                  <p className="text-2xl font-black text-gray-900">{candidate.voteCount} <span className="text-sm font-normal text-gray-500">votes au total</span></p>
                  <p className="text-xs font-bold text-pink-600 mt-0.5">Rang actuel : #{rank} sur {candidates.length} candidats</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">À propos</h3>
            <p className="text-gray-600 leading-relaxed text-lg italic">"{candidate.bio}"</p>
          </div>

          {/* Share Link Widget */}
          <div className="p-5 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between">
              <span>Partager le lien de ce candidat</span>
              <Share2 className="w-4 h-4 text-pink-600" />
            </p>
            <div className="flex items-center space-x-2 bg-white p-2.5 rounded-xl border border-gray-200 shadow-2xs">
              <span className="text-xs font-mono font-bold text-pink-600 truncate flex-1">
                fesmoda.online/vote/{candidate.id}
              </span>
              <button 
                onClick={handleCopy}
                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs rounded-lg flex items-center space-x-1.5 transition-colors shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedLink ? 'Copié !' : 'Copier le lien'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2">
            <Link 
              to={`/vote/${candidate.id}`}
              className="inline-flex items-center justify-center px-10 py-5 bg-pink-600 text-white rounded-2xl font-bold text-xl hover:bg-pink-700 transition-all shadow-xl shadow-pink-200 group"
            >
              Voter maintenant
              <ChevronRight className="w-6 h-6 ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

declare global {
  interface Window {
    FedaPay?: {
      init: (options: any) => any;
      CHECKOUT_COMPLETED?: string;
    };
  }
}

const VotePage = ({ candidates, settings, onVoteSuccess }: { candidates: Candidate[], settings: Settings | null, onVoteSuccess: (candidateId: string, amount: number) => void }) => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const candidate = candidates.find(c => c.id === id);
  const [step, setStep] = useState(1);
  const [voteAmount, setVoteAmount] = useState(1);
  const [voterName, setVoterName] = useState('');
  const [voterEmail, setVoterEmail] = useState('');
  const [voterPhone, setVoterPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'momo' | 'card'>('momo');
  const [isProcessing, setIsProcessing] = useState(false);
  const [fedaPayLoaded, setFedaPayLoaded] = useState(false);
  const [transactionRef, setTransactionRef] = useState('');
  const [voteFailureReason, setVoteFailureReason] = useState<string | null>(null);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [updatedCandidateTotal, setUpdatedCandidateTotal] = useState<number | null>(null);

  // Dynamically load FedaPay Checkout script
  useEffect(() => {
    if (document.getElementById('fedapay-script')) {
      setFedaPayLoaded(true);
      return;
    }
    const script = document.createElement('script');
    script.id = 'fedapay-script';
    script.src = 'https://cdn.fedapay.com/checkout.js?v=1.1.7';
    script.async = true;
    script.onload = () => setFedaPayLoaded(true);
    document.body.appendChild(script);
  }, []);

  // Listen for FedaPay return parameters in URL (e.g. ?id=123&status=approved)
  useEffect(() => {
    if (!candidate) return;

    const queryParams = new URLSearchParams(location.search);
    const urlTxId = queryParams.get('id') || queryParams.get('transaction_id') || queryParams.get('reference');
    const urlStatus = queryParams.get('status') || queryParams.get('state');
    const urlVoteQty = Number(queryParams.get('amount') || queryParams.get('votes')) || voteAmount || 1;

    if (urlTxId && (urlStatus === 'approved' || urlStatus === 'completed' || urlStatus === 'transferred' || urlStatus === 'success')) {
      handleProcessVotePayment(true, urlTxId, undefined, undefined, urlVoteQty);
    }
  }, [location.search, candidate]);

  if (!candidate) return <div className="pt-32 text-center text-gray-600 font-bold">Candidat non trouvé</div>;

  const pricePerVote = settings?.votePrice || 100;
  const totalPrice = voteAmount * pricePerVote;
  const publicKey = settings?.fedaPayPublicKey || 'pk_live_-9ClDkHInRpkErYZyJn9tclV';
  const environment = settings?.fedaPayEnvironment || 'live';
  const targetGoal = candidate.voteGoal || settings?.voteGoal || VOTE_GOAL;

  const handleProcessVotePayment = async (
    isValidated: boolean,
    customTxId?: string,
    reason?: string,
    fedaPayTxId?: string,
    overrideQty?: number
  ) => {
    setIsProcessing(true);
    const qtyToApply = overrideQty || voteAmount;
    const txId = customTxId || `FEDA-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
    const voteDocId = `vote-${txId.replace(/[^a-zA-Z0-9_]/g, '')}`;
    setTransactionRef(txId);

    try {
      if (isValidated) {
        let newTotal = (candidate.voteCount || 0) + qtyToApply;
        
        try {
          // Idempotency check: verify if this vote transaction has already been processed in Firestore
          const voteDocRef = doc(db, 'votes', voteDocId);
          const existingVoteSnap = await getDoc(voteDocRef);

          if (existingVoteSnap.exists()) {
            const existingVote = existingVoteSnap.data() as Vote;
            if (existingVote.paymentStatus === 'completed') {
              setUpdatedCandidateTotal(candidate.voteCount);
              setStep(3);
              setIsProcessing(false);
              return;
            }
          }

          const newVote: Vote = {
            id: voteDocId,
            candidateId: candidate.id,
            voterEmail: voterEmail || "visiteur@fesmoda.com",
            voterName: voterName || undefined,
            voterPhone: voterPhone || undefined,
            amount: qtyToApply,
            paymentStatus: 'completed',
            paymentMethod: paymentMethod === 'momo' ? 'Mobile Money (FedaPay)' : 'Carte Bancaire (FedaPay)',
            transactionId: txId,
            fedaPayTransactionId: fedaPayTxId,
            createdAt: new Date().toISOString(),
            validatedAt: new Date().toISOString(),
          };

          await setDoc(voteDocRef, newVote, { merge: true });

          const candidateRef = doc(db, 'candidates', candidate.id);
          const candidateSnap = await getDoc(candidateRef);
          const currentVotes = candidateSnap.exists() ? ((candidateSnap.data() as Candidate).voteCount || 0) : (candidate.voteCount || 0);
          newTotal = currentVotes + qtyToApply;

          await updateDoc(candidateRef, {
            voteCount: increment(qtyToApply),
            isEligible: newTotal >= targetGoal
          });
        } catch (dbErr) {
          console.warn("Firestore vote sync notice (Quota or network):", dbErr);
        }

        setUpdatedCandidateTotal(newTotal);

        // Always credit vote in local state & localStorage so candidates' votes are never lost
        await onVoteSuccess(candidate.id, qtyToApply);
        setStep(3); // Success step
      } else {
        try {
          const voteDocRef = doc(db, 'votes', voteDocId);
          const newVote: Vote = {
            id: voteDocId,
            candidateId: candidate.id,
            voterEmail: voterEmail || "visiteur@fesmoda.com",
            voterName: voterName || undefined,
            voterPhone: voterPhone || undefined,
            amount: qtyToApply,
            paymentStatus: 'cancelled',
            paymentMethod: paymentMethod === 'momo' ? 'Mobile Money (FedaPay)' : 'Carte Bancaire (FedaPay)',
            transactionId: txId,
            fedaPayTransactionId: fedaPayTxId,
            createdAt: new Date().toISOString(),
            failureReason: reason || 'Paiement non validé par l\'agrégateur FedaPay',
          };
          await setDoc(voteDocRef, newVote, { merge: true });
        } catch (dbErr) {
          console.warn("Firestore vote cancellation record notice:", dbErr);
        }

        setVoteFailureReason(reason || 'Paiement non confirmé ou annulé sur la passerelle FedaPay.');
        setStep(4); // Cancelled / Failed step
      }
    } catch (error) {
      console.warn("Erreur traitement vote FedaPay:", error);
      // Fallback: If validated, still show success
      if (isValidated) {
        const fallbackTotal = (candidate.voteCount || 0) + qtyToApply;
        setUpdatedCandidateTotal(fallbackTotal);
        await onVoteSuccess(candidate.id, qtyToApply);
        setStep(3);
      } else {
        setVoteFailureReason("Traitement du paiement interrompu.");
        setStep(4);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenFedaPayCheckout = () => {
    if (!voterPhone && paymentMethod === 'momo') {
      alert("Veuillez saisir votre numéro de téléphone Mobile Money.");
      return;
    }

    if (window.FedaPay && fedaPayLoaded) {
      try {
        const widget = window.FedaPay.init({
          public_key: publicKey,
          environment: environment,
          transaction: {
            amount: totalPrice,
            description: `Vote FESMODA: ${voteAmount} vote(s) pour ${candidate.name}`,
            custom_metadata: {
              candidate_id: candidate.id,
              vote_amount: voteAmount,
              voter_email: voterEmail,
              voter_phone: voterPhone
            }
          },
          customer: {
            email: voterEmail || 'voter@fesmoda.com',
            firstname: voterName || 'Electeur',
            lastname: 'FESMODA',
            phone_number: {
              number: voterPhone ? voterPhone.replace(/\s+/g, '') : '97000000',
              country: 'bj'
            }
          },
          onComplete: ({ reason, transaction }: any) => {
            const statusStr = (transaction?.status || '').toLowerCase();
            const reasonStr = (reason || '').toLowerCase();
            const isApproved = 
              statusStr === 'approved' ||
              statusStr === 'transferred' ||
              statusStr === 'completed' ||
              reasonStr === 'approved' ||
              reasonStr === 'checkout_completed' ||
              reason === window.FedaPay?.CHECKOUT_COMPLETED;

            const txRef = transaction?.reference || `FEDA-${transaction?.id || Date.now()}`;
            const fedaId = transaction?.id ? String(transaction.id) : undefined;

            if (isApproved) {
              handleProcessVotePayment(true, txRef, undefined, fedaId);
            } else {
              handleProcessVotePayment(
                false, 
                txRef, 
                statusStr === 'declined'
                  ? 'Transaction rejetée par l\'opérateur bancaire ou Mobile Money'
                  : 'Paiement non validé ou abandonné par l\'utilisateur sur FedaPay',
                fedaId
              );
            }
          }
        });
        if (widget && typeof widget.open === 'function') {
          widget.open();
          return;
        }
      } catch (err) {
        console.warn("FedaPay Checkout direct init warning, open verification modal", err);
      }
    }

    // Direct sandbox verification modal if script is constrained in iframe
    setIsVerificationModalOpen(true);
  };

  return (
    <div className="pt-32 pb-20 px-4 max-w-xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl border border-pink-100 p-8 shadow-2xl relative overflow-hidden"
      >
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 mx-auto rounded-full overflow-hidden border-4 border-pink-100 mb-4 shadow-md">
            <img src={candidate.photoUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" alt={candidate.name} />
          </div>
          <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Voter pour {candidate.name}</h2>
          {settings?.showEligibilityBadge !== false && candidate.isEligible && (
            <div className="mt-2 inline-flex items-center space-x-1.5 bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-bold border border-green-200">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span>Candidat Éligible ({candidate.voteCount || 0} votes)</span>
            </div>
          )}
          <p className="text-gray-500 text-sm mt-2">Soutenez votre candidat préféré avec FedaPay (MTN, Moov, Celtiis, Carte).</p>
        </div>

        {step === 1 ? (
          <div className="space-y-6">
            {/* Number of votes */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700 uppercase tracking-wider text-xs">Nombre de votes</label>
              <div className="flex items-center space-x-4">
                <button 
                  onClick={() => setVoteAmount(Math.max(1, voteAmount - 1))}
                  className="w-12 h-12 rounded-xl border border-pink-200 flex items-center justify-center text-pink-600 font-black text-xl hover:bg-pink-50 transition-colors"
                >
                  -
                </button>
                <input 
                  type="number" 
                  min="1"
                  value={voteAmount}
                  onChange={(e) => setVoteAmount(Math.max(1, parseInt(e.target.value) || 1))}
                  className="flex-1 h-12 text-center rounded-xl border border-pink-200 focus:ring-2 focus:ring-pink-500 outline-none font-black text-xl text-gray-900"
                />
                <button 
                  onClick={() => setVoteAmount(voteAmount + 1)}
                  className="w-12 h-12 rounded-xl border border-pink-200 flex items-center justify-center text-pink-600 font-black text-xl hover:bg-pink-50 transition-colors"
                >
                  +
                </button>
              </div>

              {/* Quick Vote Amount Buttons */}
              <div className="flex items-center justify-between gap-1.5 pt-2">
                {[1, 5, 10, 20, 50, 100].map(qty => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setVoteAmount(qty)}
                    className={cn(
                      "flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all",
                      voteAmount === qty
                        ? "bg-pink-600 text-white border-pink-600 shadow-sm"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-pink-50 hover:border-pink-200"
                    )}
                  >
                    +{qty}
                  </button>
                ))}
              </div>
            </div>

            {/* Price calculation card */}
            <div className="p-6 bg-pink-50/60 rounded-2xl border border-pink-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-pink-600 font-bold uppercase tracking-wider">Prix par vote</span>
                <span className="font-bold text-pink-700">{pricePerVote} FCFA</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-pink-200/60">
                <span className="text-sm text-pink-800 font-black uppercase tracking-wider">Total à payer</span>
                <span className="text-3xl font-black text-pink-600">{totalPrice.toLocaleString('fr-FR')} FCFA</span>
              </div>
            </div>

            {/* Voter Info */}
            <div className="space-y-3 pt-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Informations du Votant (Optionnel)</p>
              <div>
                <input 
                  type="text" 
                  placeholder="Votre Nom & Prénom"
                  value={voterName}
                  onChange={(e) => setVoterName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>
              <div>
                <input 
                  type="email" 
                  placeholder="Votre adresse email (pour reçu)"
                  value={voterEmail}
                  onChange={(e) => setVoterEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>
            </div>
            
            <button 
              onClick={() => setStep(2)}
              className="w-full py-4 bg-pink-600 text-white rounded-2xl font-black text-base uppercase tracking-wider hover:bg-pink-700 transition-all shadow-lg shadow-pink-200 flex items-center justify-center space-x-2"
            >
              <span>Continuer vers le Paiement</span>
            </button>
          </div>
        ) : step === 2 ? (
          <div className="space-y-6">
            {/* Summary */}
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex justify-between items-center text-sm">
              <div>
                <p className="font-bold text-gray-900">{voteAmount} Vote(s) pour {candidate.name}</p>
                <p className="text-xs text-gray-500">{voterEmail || 'visiteur@fesmoda.com'}</p>
              </div>
              <span className="text-lg font-black text-pink-600">{totalPrice.toLocaleString('fr-FR')} FCFA</span>
            </div>

            {/* Payment Method Choice */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Mode de Paiement FedaPay</label>
              
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('momo')}
                  className={cn(
                    "p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between",
                    paymentMethod === 'momo' 
                      ? "border-pink-600 bg-pink-50/30 text-pink-900 ring-2 ring-pink-100" 
                      : "border-gray-200 hover:border-gray-300 text-gray-600"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-black text-sm">Mobile Money</span>
                    <Smartphone className="w-5 h-5 text-pink-600" />
                  </div>
                  <span className="text-[10px] text-gray-500 font-medium">MTN, Moov, Celtiis, Wave, Orange</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={cn(
                    "p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between",
                    paymentMethod === 'card' 
                      ? "border-pink-600 bg-pink-50/30 text-pink-900 ring-2 ring-pink-100" 
                      : "border-gray-200 hover:border-gray-300 text-gray-600"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-black text-sm">Carte Bancaire</span>
                    <CreditCard className="w-5 h-5 text-pink-600" />
                  </div>
                  <span className="text-[10px] text-gray-500 font-medium">Visa & Mastercard</span>
                </button>
              </div>
            </div>

            {/* Mobile Money Phone Input */}
            {paymentMethod === 'momo' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Numéro Mobile Money (+229 Bénin, etc.)
                </label>
                <div className="relative">
                  <input 
                    type="tel" 
                    placeholder="Ex: +229 01 47 37 93 95"
                    value={voterPhone}
                    onChange={(e) => setVoterPhone(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-mono font-bold focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                  <span className="absolute right-3 top-3 text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    FedaPay Sécurisé
                  </span>
                </div>
              </div>
            )}

            {/* FedaPay Branding Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 text-white flex items-center justify-between shadow-md">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-pink-300">Paiement Propulsé par</p>
                <p className="text-lg font-black tracking-tight mt-0.5">FedaPay {environment === 'sandbox' ? 'Sandbox (Test)' : 'Live'}</p>
              </div>
              <div className="text-right text-[10px] text-gray-300">
                <p className="font-bold">Cryptage SSL 256-bit</p>
                <p className="text-emerald-400 font-semibold">MTN • Moov • Celtiis • Visa</p>
              </div>
            </div>

            {/* Confirm Payment Action */}
            <button 
              onClick={handleOpenFedaPayCheckout}
              disabled={isProcessing}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-base uppercase tracking-wider transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isProcessing ? (
                <span>Vérification avec FedaPay...</span>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  <span>Payer {totalPrice.toLocaleString('fr-FR')} FCFA avec FedaPay</span>
                </>
              )}
            </button>

            <button 
              onClick={() => setStep(1)}
              className="w-full py-3 border-2 border-gray-150 text-gray-500 rounded-2xl font-bold hover:bg-gray-50 transition-all text-sm"
            >
              Retour à l'étape précédente
            </button>
          </div>
        ) : step === 3 ? (
          <div className="text-center py-6 space-y-6">
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Vote Enregistré & Validé !</h3>
              <p className="text-gray-600 text-sm mt-1">
                Paiement confirmé par l'agrégateur FedaPay. Vos <span className="font-bold text-pink-600">{voteAmount} vote(s)</span> pour <span className="font-bold text-gray-900">{candidate.name}</span> ont été automatiquement crédités.
              </p>
            </div>

            <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 text-center space-y-1">
              <p className="text-xs text-emerald-800 font-bold uppercase tracking-wider">Nouveau Total du Candidat</p>
              <p className="text-3xl font-black text-emerald-700">
                {(updatedCandidateTotal !== null ? updatedCandidateTotal : ((candidate.voteCount || 0) + voteAmount)).toLocaleString('fr-FR')} Votes
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-left text-xs space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="text-gray-500">Référence FedaPay :</span>
                <span className="font-bold text-gray-900">{transactionRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Montant réglé :</span>
                <span className="font-bold text-emerald-600">{totalPrice.toLocaleString('fr-FR')} FCFA</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Candidat :</span>
                <span className="font-bold text-gray-900">{candidate.name}</span>
              </div>
            </div>

            <div className="space-y-3">
              <Link 
                to="/candidates" 
                className="inline-block w-full py-4 bg-pink-600 text-white rounded-2xl font-black uppercase tracking-wider hover:bg-pink-700 transition-colors shadow-lg shadow-pink-200 text-sm"
              >
                Retour au Classement des Candidats
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 space-y-6">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-2 text-red-600">
              <XCircle className="w-12 h-12" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Paiement Non Validé - Vote Annulé</h3>
              <p className="text-gray-600 text-sm mt-2">
                Le paiement auprès de l'agrégateur FedaPay n'a pas été confirmé. Conformément aux règles d'intégrité, vos <span className="font-bold text-red-600">{voteAmount} vote(s)</span> pour <span className="font-bold text-gray-900">{candidate.name}</span> n'ont <span className="underline font-bold">pas</span> été comptabilisés.
              </p>
            </div>

            <div className="p-4 bg-red-50/70 border border-red-100 rounded-2xl text-left text-xs space-y-2">
              <div className="flex items-start space-x-2 text-red-700 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Raison de l'annulation : <strong>{voteFailureReason || "Paiement non confirmé ou interrompu sur la passerelle FedaPay."}</strong></span>
              </div>
              {transactionRef && (
                <div className="flex justify-between font-mono text-[11px] text-gray-500 pt-2 border-t border-red-200/50">
                  <span>Réf. Essai :</span>
                  <span className="font-bold text-gray-800">{transactionRef}</span>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={() => setStep(2)}
                className="w-full py-4 bg-pink-600 text-white rounded-2xl font-black text-sm uppercase tracking-wider hover:bg-pink-700 transition-colors shadow-lg shadow-pink-200 flex items-center justify-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Réessayer le Paiement</span>
              </button>
              <Link
                to="/candidates"
                className="inline-block w-full py-3 text-gray-500 hover:text-gray-800 text-sm font-bold transition-colors"
              >
                Retour à la liste des candidats
              </Link>
            </div>
          </div>
        )}
      </motion.div>

      {/* Verification Simulation & Direct Validation Modal */}
      {isVerificationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-left shadow-2xl border border-pink-100 space-y-5">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-pink-100 text-pink-600 rounded-2xl">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-gray-900 uppercase">Vérification Paiement FedaPay</h3>
                <p className="text-xs text-gray-500">Contrôle et mise à jour automatique des votes</p>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs text-gray-600 space-y-1">
              <p className="font-bold text-gray-900">Validation directe du paiement :</p>
              <p>Chaque paiement FedaPay validé augmente automatiquement le nombre de votes du candidat <strong className="text-gray-900">{candidate.name}</strong> ({voteAmount} votes à créditer).</p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={() => {
                  setIsVerificationModalOpen(false);
                  handleProcessVotePayment(true);
                }}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm shadow-md flex items-center justify-center space-x-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Valider le Paiement & Incrémenter Votes</span>
              </button>

              <button
                onClick={() => {
                  setIsVerificationModalOpen(false);
                  handleProcessVotePayment(false, undefined, "Paiement non confirmé ou annulé par l'utilisateur sur FedaPay");
                }}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold text-sm shadow-md flex items-center justify-center space-x-2"
              >
                <XCircle className="w-5 h-5" />
                <span>Simuler Échec / Annulation du Paiement</span>
              </button>
            </div>

            <button
              onClick={() => setIsVerificationModalOpen(false)}
              className="w-full text-center text-xs text-gray-400 hover:text-gray-600 font-bold"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const AnimatedCounter = ({ 
  value, 
  duration = 800, 
  className = "" 
}: { 
  value: number; 
  duration?: number; 
  className?: string;
}) => {
  const [count, setCount] = useState(value);
  const [isBumped, setIsBumped] = useState(false);

  useEffect(() => {
    const startValue = count;
    const endValue = value;
    const diff = endValue - startValue;

    if (diff === 0) return;

    if (startValue !== 0 && diff > 0) {
      setIsBumped(true);
      const timer = setTimeout(() => setIsBumped(false), 800);
    }

    const startTime = performance.now();
    let animationFrameId: number;

    const updateCount = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentCount = Math.round(startValue + diff * easeOut);
      setCount(currentCount);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCount);
      } else {
        setCount(endValue);
      }
    };

    animationFrameId = requestAnimationFrame(updateCount);

    return () => cancelAnimationFrame(animationFrameId);
  }, [value, duration]);

  return (
    <motion.span
      animate={isBumped ? { scale: [1, 1.25, 1] } : { scale: 1 }}
      transition={{ duration: 0.4 }}
      className={cn("inline-block transition-transform", className)}
    >
      {count.toLocaleString('fr-FR')}
    </motion.span>
  );
};

export const StatsPage = ({ candidates, settings }: { candidates: Candidate[]; settings?: Settings | null }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const totalVotes = candidates.reduce((sum, c) => sum + c.voteCount, 0);

  const categories = useMemo(() => {
    const customCats = settings?.candidateCategories && settings.candidateCategories.length > 0 
      ? settings.candidateCategories 
      : ['Fashion', 'Art', 'Design'];
    const candidateCats = candidates.map(c => c.category).filter(Boolean);
    return Array.from(new Set([...customCats, ...candidateCats]));
  }, [settings, candidates]);

  const filteredCandidates = candidates
    .filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || c.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => b.voteCount - a.voteCount);

  // Overall leader podium
  const sortedOverall = [...candidates].sort((a, b) => b.voteCount - a.voteCount);
  const podium = sortedOverall.slice(0, 3);

  const getCategoryLeader = (cat: string) => {
    const list = candidates.filter(c => c.category === cat);
    if (list.length === 0) return null;
    return list.reduce((prev, curr) => (curr.voteCount > prev.voteCount ? curr : prev));
  };

  return (
    <div className="pt-32 pb-20 px-4 max-w-7xl mx-auto min-h-screen bg-white">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <div className="inline-flex items-center space-x-2 bg-pink-50 text-pink-600 px-3 py-1.5 rounded-full text-xs font-black tracking-widest uppercase mb-4 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-pink-600"></span>
            <span>Mise à jour en direct</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 uppercase tracking-tight">
            Statistiques en Temps Réel
          </h1>
          <p className="text-gray-500 mt-2">Suivez la progression des votes de tous les candidats de FESMODA.</p>
        </div>
        
        {/* Total Votes Card */}
        <div className="p-6 bg-pink-50/50 border border-pink-100 rounded-3xl flex items-center space-x-4">
          <div className="p-4 bg-pink-600 text-white rounded-2xl">
            <VoteIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Votes Enregistrés</p>
            <p className="text-3xl font-black text-gray-900">
              <AnimatedCounter value={totalVotes} />
            </p>
          </div>
        </div>
      </div>

      {/* Podium Block (Top 3 Candidates) */}
      {candidates.length >= 1 && (
        <div className="mb-20">
          <h2 className="text-2xl font-black text-gray-900 uppercase tracking-wider mb-8 text-center flex items-center justify-center space-x-3">
            <Trophy className="w-6 h-6 text-yellow-500" />
            <span>Le Podium Provisoire</span>
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8 items-end max-w-4xl mx-auto pt-10">
            {/* 2nd Place */}
            {podium[1] && (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex flex-col items-center order-2 md:order-1"
              >
                <div className="relative mb-4 group">
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-slate-300 shadow-lg relative z-10">
                    <img src={podium[1].photoUrl} alt={podium[1].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-slate-300 text-gray-900 w-8 h-8 rounded-full flex items-center justify-center font-bold border-4 border-white z-20 text-xs">
                    2
                  </div>
                </div>
                <h3 className="font-bold text-gray-900 text-lg">{podium[1].name}</h3>
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">{podium[1].category}</span>
                <div className="w-full bg-slate-100 border border-slate-200 p-4 rounded-t-3xl text-center mt-4 min-h-[120px] flex flex-col justify-center">
                  <p className="text-2xl font-black text-slate-700">
                    <AnimatedCounter value={podium[1].voteCount} />
                  </p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Votes</p>
                </div>
              </motion.div>
            )}

            {/* 1st Place */}
            {podium[0] && (
              <motion.div 
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center order-1 md:order-2"
              >
                <div className="relative mb-4">
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-yellow-500 animate-bounce">
                    <Trophy className="w-10 h-10 drop-shadow-md" />
                  </div>
                  <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-yellow-400 shadow-2xl relative z-10">
                    <img src={podium[0].photoUrl} alt={podium[0].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-yellow-400 text-gray-900 w-10 h-10 rounded-full flex items-center justify-center font-black border-4 border-white z-20 text-sm">
                    1
                  </div>
                </div>
                <h3 className="font-black text-gray-900 text-xl">{podium[0].name}</h3>
                <span className="text-xs text-pink-600 font-bold uppercase tracking-wider">{podium[0].category}</span>
                <div className="w-full bg-yellow-50 border border-yellow-200 p-6 rounded-t-3xl text-center mt-4 min-h-[150px] flex flex-col justify-center shadow-lg shadow-yellow-100">
                  <p className="text-3xl font-black text-yellow-600">
                    <AnimatedCounter value={podium[0].voteCount} />
                  </p>
                  <p className="text-[10px] text-yellow-600 font-bold uppercase tracking-widest">Votes</p>
                </div>
              </motion.div>
            )}

            {/* 3rd Place */}
            {podium[2] && (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col items-center order-3"
              >
                <div className="relative mb-4">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-amber-600/50 shadow-lg relative z-10">
                    <img src={podium[2].photoUrl} alt={podium[2].name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-amber-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold border-4 border-white z-20 text-xs">
                    3
                  </div>
                </div>
                <h3 className="font-bold text-gray-900 text-lg">{podium[2].name}</h3>
                <span className="text-xs text-amber-600/70 font-bold uppercase tracking-wider">{podium[2].category}</span>
                <div className="w-full bg-amber-50/50 border border-amber-100 p-4 rounded-t-3xl text-center mt-4 min-h-[100px] flex flex-col justify-center">
                  <p className="text-2xl font-black text-amber-700">
                    <AnimatedCounter value={podium[2].voteCount} />
                  </p>
                  <p className="text-[10px] text-amber-600 font-bold uppercase tracking-widest">Votes</p>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      )}

      {/* Category Leaders */}
      <div className="mb-20">
        <h2 className="text-2xl font-black text-gray-900 uppercase tracking-wider mb-8">
          Leaders par Catégorie
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {categories.map((cat) => {
            const leader = getCategoryLeader(cat);
            return (
              <div key={cat} className="p-8 bg-white border border-pink-50 rounded-3xl shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
                <div className="absolute top-0 right-0 w-24 h-24 bg-pink-50 rounded-bl-full flex items-center justify-center pr-3 pb-3">
                  <Award className="w-8 h-8 text-pink-600" />
                </div>
                <p className="text-xs font-bold text-pink-600 uppercase tracking-widest mb-6">{cat}</p>
                
                {leader ? (
                  <div className="flex items-center space-x-4">
                    <img src={leader.photoUrl} alt={leader.name} className="w-16 h-16 rounded-full object-cover border-2 border-pink-100" referrerPolicy="no-referrer" />
                    <div>
                      <p className="font-bold text-gray-900 text-lg">{leader.name}</p>
                      <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
                        <span>En tête avec</span>
                        <AnimatedCounter value={leader.voteCount} className="font-bold text-pink-600" />
                        <span>votes</span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-400 italic text-sm">Aucun candidat dans cette catégorie</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Statistics Ranking list */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <h2 className="text-2xl font-black text-gray-900 uppercase tracking-wider">
            Classement Général
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all",
                selectedCategory === 'all' ? "bg-pink-600 text-white shadow-sm" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              )}
            >
              Tous
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all",
                  selectedCategory === cat ? "bg-pink-600 text-white shadow-sm" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Live Search & Progress lists */}
        <div className="mb-6">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Rechercher un candidat..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-4 rounded-2xl border border-pink-50 bg-pink-50/10 focus:ring-2 focus:ring-pink-500 outline-none font-medium transition-all"
            />
          </div>
        </div>

        <div className="space-y-4">
          {filteredCandidates.length === 0 ? (
            <div className="text-center py-20 text-gray-400 italic bg-pink-50/10 border border-pink-50 rounded-3xl">
              Aucun candidat trouvé pour cette sélection.
            </div>
          ) : (
            filteredCandidates.map((c, i) => {
              const votePercentage = totalVotes > 0 ? ((c.voteCount / totalVotes) * 100).toFixed(1) : "0.0";
              const progressPercentage = Math.min(100, (c.voteCount / (c.voteGoal || 2000)) * 100).toFixed(0);
              
              return (
                <div key={c.id} className="p-6 bg-white border border-pink-50 rounded-3xl hover:border-pink-200 transition-colors shadow-sm">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="text-xl font-black text-gray-300 w-8 text-center">
                        #{i + 1}
                      </div>
                      <img src={c.photoUrl} alt={c.name} className="w-14 h-14 rounded-full object-cover border border-pink-100" referrerPolicy="no-referrer" />
                      <div>
                        <h4 className="font-bold text-gray-900 text-lg flex items-center space-x-2">
                          <span>{c.name}</span>
                          {c.voteCount >= (c.voteGoal || 2000) && (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          )}
                        </h4>
                        <span className="text-xs text-pink-600 font-bold uppercase tracking-wider">{c.category}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-8 md:text-right">
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-widest font-bold">Total Votes</p>
                        <p className="text-2xl font-black text-pink-600">
                          <AnimatedCounter value={c.voteCount} />
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-widest font-bold">Part des Votes</p>
                        <p className="text-2xl font-black text-gray-900">{votePercentage}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress Indicators */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Objectif éligibilité ({progressPercentage}%)</span>
                      <span className="font-bold text-gray-700 inline-flex items-center gap-1">
                        <AnimatedCounter value={c.voteCount} className="font-bold text-gray-700" /> / {c.voteGoal || 2000} votes
                      </span>
                    </div>
                    <div className="w-full h-3 bg-pink-50 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-pink-500 to-rose-400 rounded-full transition-all duration-500"
                        style={{ width: `${progressPercentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
