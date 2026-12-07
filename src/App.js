import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './SupabaseClient'; 
import LandingPage from './LandingPage';
import CourseInfoPage from './CourseInfoPage';
import RegistrationPage from './RegistrationPage';
import CyclePage from './CyclePage';
import LevelsPage from './LevelsPage';
import FreeLesson from './FreeLesson';
import AdminHub from './AdminHub';
import StudentHub from './StudentHub';
import TeacherHub from './TeacherHub';
import PlacementTest from './components/PlacementTest';
import CataLanding from './Cata-Beta/CataLanding';
import SplashScreen from './components/SplashScreen';
import DomusApp from './DomusApp';
import SecurityWatermark from './components/SecurityWatermark';

// ==========================================
// RBAC & LOCALIZATION WRAPPER COMPONENT
// ==========================================
const ProtectedRoute = ({ children, allowedRoles, forcedLanguage, isStudentHub = false, onUnauthorized }) => {
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const checkAuthAndRole = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        onUnauthorized();
        return;
      }

      // Consultar el rol en profiles con fallback a metadata
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      const rawRole = profile?.role || session.user.app_metadata?.role || '';
      const userRole = rawRole.trim().toUpperCase();

      if (!userRole) {
        onUnauthorized();
        return;
      }

      // Normalizar roles permitidos a mayúsculas
      const normalizedAllowed = allowedRoles.map(r => r.toUpperCase());

      if (normalizedAllowed.includes(userRole) || userRole === 'GENERAL_MANAGER' || userRole === 'ADMIN') {
        setIsAuthorized(true);
        applyLocalization(forcedLanguage);
      } else {
        onUnauthorized();
      }
      
      setLoading(false);
    };

    checkAuthAndRole();
  }, [allowedRoles, forcedLanguage, isStudentHub, onUnauthorized]);

  const applyLocalization = (lang) => {
    document.documentElement.lang = lang;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#eef5fc]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#08203e]"></div>
      </div>
    );
  }

  return isAuthorized ? children : null;
};

// ==========================================
// MAIN APP COMPONENT
// ==========================================
export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [watermarkUser, setWatermarkUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    return hash || 'home';
  });

  // --- GLOBAL DOM PROTECTION & FORENSIC WATERMARK LOCK ---
  useEffect(() => {
    let active = true;

    // 1. Anti-Translation (Always applies to everyone)
    document.documentElement.lang = 'en';
    document.documentElement.classList.add('notranslate');
    document.documentElement.setAttribute('translate', 'no');

    let metaGoogle = document.querySelector('meta[name="google"]');
    if (!metaGoogle) {
      metaGoogle = document.createElement('meta');
      metaGoogle.name = 'google';
      document.head.appendChild(metaGoogle);
    }
    metaGoogle.content = 'notranslate';

    // 2. Dynamic Anti-Theft Handlers (NEVER active for Admin / General Manager)
    const isExemptRoute = () =>
      window.location.hash === '#cata-beta' || window.location.hash === '#domus';

    const handleContextMenu = (e) => {
      if (window.__OLA_IS_ADMIN__ || isExemptRoute()) return;
      e.preventDefault();
    };

    const handleKeyDown = (e) => {
      if (window.__OLA_IS_ADMIN__ || isExemptRoute()) return;
      const key = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 's', 'p', 'u'].includes(key)) {
        e.preventDefault();
      }
      if (key === 'printscreen') {
        e.preventDefault();
      }
    };

    const handleClipboardBlock = (e) => {
      if (window.__OLA_IS_ADMIN__ || isExemptRoute()) return;
      e.preventDefault();
    };

    const handleDragStart = (e) => {
      if (window.__OLA_IS_ADMIN__ || isExemptRoute()) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'img' || tag === 'canvas' || tag === 'video') {
        e.preventDefault();
      }
    };

    const applyRestrictions = () => {
      document.addEventListener('contextmenu', handleContextMenu);
      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('copy', handleClipboardBlock);
      document.addEventListener('cut', handleClipboardBlock);
      document.addEventListener('paste', handleClipboardBlock);
      document.addEventListener('dragstart', handleDragStart);

      if (!document.getElementById('anti-theft-style')) {
        const style = document.createElement('style');
        style.id = 'anti-theft-style';
        style.innerHTML = `
          body {
            -webkit-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            user-select: none;
            -webkit-touch-callout: none;
          }
          /* Allow typing cursor inside input fields without enabling copy/paste */
          input, textarea {
            -webkit-user-select: text;
            -moz-user-select: text;
            -ms-user-select: text;
            user-select: text;
          }
          @media print {
            body * {
              visibility: hidden !important;
            }
            body::before {
              content: "OutLoud Language Academy — Proprietary Material. Printing is disabled.";
              visibility: visible !important;
              position: fixed;
              inset: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              font-family: Montserrat, sans-serif;
              font-weight: 800;
              font-size: 18px;
              color: #1e2246;
              background: #ffffff;
            }
          }
        `;
        document.head.appendChild(style);
      }
    };

    const removeRestrictions = () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('copy', handleClipboardBlock);
      document.removeEventListener('cut', handleClipboardBlock);
      document.removeEventListener('paste', handleClipboardBlock);
      document.removeEventListener('dragstart', handleDragStart);
      const style = document.getElementById('anti-theft-style');
      if (style) style.remove();
    };

    // 3. Resolve definitive role from BOTH profiles table & app_metadata
    const enforceSecurityLevel = async (incomingSession = null) => {
      const session =
        incomingSession !== null
          ? incomingSession
          : (await supabase.auth.getSession()).data?.session || null;

      if (!active) return;

      if (!session?.user) {
        window.__OLA_IS_ADMIN__ = false;
        window.__OLA_WATERMARK_LINES__ = null;
        setWatermarkUser(null);
        applyRestrictions();
        window.dispatchEvent(new Event('ola-security-change'));
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, first_name, last_name, email')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!active) return;

      const resolvedRole = (
        profile?.role ||
        session.user.app_metadata?.role ||
        ''
      )
        .trim()
        .toUpperCase();

      const isAdmin = resolvedRole === 'ADMIN' || resolvedRole === 'GENERAL_MANAGER';
      window.__OLA_IS_ADMIN__ = isAdmin;

      if (isAdmin) {
        // Zero restrictions & zero watermark for Admin / General Manager
        removeRestrictions();
        window.__OLA_WATERMARK_LINES__ = null;
        setWatermarkUser(null);
      } else {
        // Full prohibitions + traceable screenshot marker for Teachers & Students
        applyRestrictions();
        const fullName =
          `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() ||
          session.user.user_metadata?.full_name ||
          session.user.email?.split('@')[0] ||
          'OutLoud User';

        setWatermarkUser({
          id: session.user.id,
          role: resolvedRole || 'USER',
          fullName,
          email: profile?.email || session.user.email || '',
        });
      }

      window.dispatchEvent(new Event('ola-security-change'));
    };

    enforceSecurityLevel();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      enforceSecurityLevel(session);
    });

    return () => {
      active = false;
      removeRestrictions();
      authListener?.subscription.unsubscribe();
    };
  }, []);
  // ------------------------------------

  useEffect(() => {
    const VALID_ROUTES = [
      'home',
      'login',
      'info',
      'cycle',
      'levels',
      'register',
      'free-lesson',
      'placement-test',
      'cata-beta',
      'domus',
      'admin',
      'teacher',
      'hub',
    ];

    const targetUrl = currentPage === 'home' ? '/' : `#${currentPage}`;
    window.history.replaceState({ page: currentPage }, '', targetUrl);

    const handlePopState = (event) => {
      if (event.state && event.state.page) {
        setCurrentPage(event.state.page);
      } else {
        const hash = window.location.hash.replace('#', '');
        if (!hash) {
          setCurrentPage('home');
        } else if (VALID_ROUTES.includes(hash)) {
          setCurrentPage(hash);
        }
      }
    };

    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (!hash) {
        setCurrentPage('home');
      } else if (VALID_ROUTES.includes(hash)) {
        setCurrentPage(hash);
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [currentPage]);

  const navigate = useCallback((page) => {
    const target = page || 'home';
    setCurrentPage(target);
    const nextUrl = target === 'home' ? '/' : `#${target}`;
    window.history.pushState({ page: target }, '', nextUrl);
  }, []);

  const handleLoginModalToggle = useCallback((isOpen) => {
    if (isOpen) {
      window.history.replaceState({ page: 'login' }, '', '#login');
    } else {
      setCurrentPage('home');
      window.history.replaceState({ page: 'home' }, '', '/');
    }
  }, []);

  const handleLoginSuccess = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate('home');
      return;
    }

    // Fetch the definitive role directly from the profiles table
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single();

    const role = (profile?.role || session.user.app_metadata?.role || '').toLowerCase();

    if (role === 'student') {
      navigate('hub');
    } else if (role === 'teacher') {
      navigate('teacher');
    } else if (role === 'admin' || role === 'general_manager') {
      navigate('admin'); 
    } else {
      // Failsafe: If no role is found at all, return cleanly to home and alert
      alert("Error: Your account has not been assigned a role yet. Contact support.");
      await supabase.auth.signOut();
      navigate('home');
    }
  };

  const handleStartFreeLesson = async () => {
    navigate('free-lesson');
    const currentCount = parseInt(localStorage.getItem('olaFreeLessonClicks') || '0') + 1;
    localStorage.setItem('olaFreeLessonClicks', currentCount.toString());
  };

  return (
    <>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      {watermarkUser && <SecurityWatermark user={watermarkUser} />}

      {(currentPage === 'home' || currentPage === 'login') && (
        <LandingPage
          initialLoginOpen={currentPage === 'login'}
          onLoginModalToggle={handleLoginModalToggle}
          onLogin={handleLoginSuccess}
          onInfoClick={() => navigate('info')}
          onPlacementClick={() => navigate('placement-test')}
          onFreeLessonClick={handleStartFreeLesson}
          onRegisterClick={() => navigate('register')}
        />
      )}

      {currentPage === 'info' && (
        <CourseInfoPage
          onReturnHome={() => navigate('home')}
          onRegister={() => navigate('register')}
          onCycleClick={() => navigate('cycle')}
          onLevelsClick={() => navigate('levels')}
        />
      )}

      {currentPage === 'cycle' && (
        <CyclePage
          onReturnHome={() => navigate('home')}
          onRegister={() => navigate('register')}
        />
      )}

      {currentPage === 'levels' && (
        <LevelsPage onReturnHome={() => navigate('home')} />
      )}

      {currentPage === 'register' && (
        <RegistrationPage 
          onReturnHome={() => navigate('home')} 
          onFreeTrialClick={handleStartFreeLesson} 
        />
      )}

      {currentPage === 'free-lesson' && (
        <FreeLesson 
          onReturnHome={() => navigate('home')} 
          onReturnToRegister={() => {
            navigate('home');
            setTimeout(() => {
              document.getElementById('enroll')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          }} 
        />
      )}

      {/* NEW: Placement Test Route (Public) */}
      {currentPage === 'placement-test' && (
        <PlacementTest />
      )}

      {/* NEW: CATA Beta Route (Isolated) */}
      {currentPage === 'cata-beta' && (
        <CataLanding />
      )}

      {currentPage === 'domus' && (
        <DomusApp />
      )}

      {/* PROTECTED ROUTES */}
      {currentPage === 'admin' && (
        <ProtectedRoute 
          allowedRoles={['GENERAL_MANAGER', 'Admin', 'ADMIN']} 
          forcedLanguage="en" 
          onUnauthorized={() => navigate('home')}
        >
          <AdminHub 
            onReturnHome={() => navigate('home')} 
          />
        </ProtectedRoute>
      )}

      {/* NEW: Dedicated Teacher Route */}
      {currentPage === 'teacher' && (
        <ProtectedRoute 
          allowedRoles={['Teacher', 'TEACHER']} 
          forcedLanguage="en" 
          onUnauthorized={() => navigate('home')}
        >
          <TeacherHub 
            onReturnHome={() => navigate('home')} 
          />
        </ProtectedRoute>
      )}

      {currentPage === 'hub' && (
        <ProtectedRoute 
          allowedRoles={['Student', 'STUDENT']} 
          forcedLanguage="en" 
          isStudentHub={true} 
          onUnauthorized={() => navigate('home')}
        >
          <StudentHub onReturnHome={() => navigate('home')} /> 
        </ProtectedRoute>
      )}
    </>
  );
}