import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  clearCachedDriveAccessToken,
  getCachedDriveAccessToken,
  isAdminEmail,
  signInWithGoogle,
  signInWithGoogleDrive,
  signOutFirebase,
} from './firebase';
import { DEFAULT_CONFIG, INITIAL_WEEKEND_COHORTES } from './data/tecciCatalog';
import { subscribeCohortes, subscribeConfig } from './services/firestoreService';
import type { CartItem, Cohorte, ConfigInstitucional, Course } from './types/tecci';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ActiveView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { CatalogSection } from './components/CatalogSection';
import { SchedulesSection } from './components/SchedulesSection';
import { RecoverySection } from './components/RecoverySection';
import { Footer } from './components/Footer';
import { ScheduleModal } from './components/ScheduleModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { MyEnrollmentsView } from './components/MyEnrollmentsView';
import { AdminPanelView } from './components/AdminPanelView';
import { AmbientParticlesBackground } from './components/MotionEffects';

const CART_STORAGE_KEY = 'tecci_cart_v1';

function loadSavedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function TecciApp() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(
    getCachedDriveAccessToken(),
  );

  const [cohortes, setCohortes] = useState<Cohorte[]>(INITIAL_WEEKEND_COHORTES);
  const [hasFirestoreCohortes, setHasFirestoreCohortes] = useState(false);
  const [config, setConfig] = useState<ConfigInstitucional>(DEFAULT_CONFIG);

  const [cart, setCart] = useState<CartItem[]>(loadSavedCart);
  const [cartOpen, setCartOpen] = useState(false);

  const [modalCourse, setModalCourse] = useState<Course | null>(null);
  const [modalCohorteId, setModalCohorteId] = useState<string | undefined>(undefined);

  const [recoveryPrefillCode, setRecoveryPrefillCode] = useState<string>('');
  const [recoveryPrefillCourseId, setRecoveryPrefillCourseId] = useState<string>('');

  const isAdmin = Boolean(currentUser?.emailVerified && isAdminEmail(currentUser.email));

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        clearCachedDriveAccessToken();
        setDriveAccessToken(null);
      }
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    const unsubCohortes = subscribeCohortes((list, hasDb) => {
      setCohortes(list);
      setHasFirestoreCohortes(hasDb);
    });
    const unsubConfig = subscribeConfig((cfg) => {
      setConfig(cfg);
    });
    return () => {
      unsubCohortes();
      unsubConfig();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const handleNavigateView = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'home' && sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSignInGoogle = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-In error:', err);
    }
  };

  const handleConnectGoogleDrive = async (): Promise<string | null> => {
    const { accessToken } = await signInWithGoogleDrive();
    setDriveAccessToken(accessToken);
    return accessToken;
  };

  const handleDriveAuthExpired = () => {
    clearCachedDriveAccessToken();
    setDriveAccessToken(null);
  };

  const handleSignOut = async () => {
    try {
      await signOutFirebase();
      setDriveAccessToken(null);
    } catch (err) {
      console.error('Sign-Out error:', err);
    }
  };

  const handleSelectCourse = (course: Course, preselectedCohorteId?: string) => {
    setModalCourse(course);
    setModalCohorteId(preselectedCohorteId);
  };

  const handleAddToCart = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
    setCartOpen(true);
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleStartRecoveryFromEnrollment = (codigo: string, cursoId?: string) => {
    setRecoveryPrefillCode(codigo);
    if (cursoId) setRecoveryPrefillCourseId(cursoId);
    handleNavigateView('home', 'recuperacion');
  };

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#F7FAFC] text-[#16324A]">
      <AmbientParticlesBackground />
      <Header
        activeView={activeView}
        onNavigateView={handleNavigateView}
        cartCount={cart.length}
        onOpenCart={() => setCartOpen(true)}
        isAdmin={isAdmin}
        customLogoDataUrl={config.logoPersonalizadoDataUrl}
      />

      <main className="flex-1 w-full">
        {activeView === 'home' && (
          <>
            <HeroSection
              youtubeUrl={config.youtubeHeroUrl}
              onExploreCatalog={() => handleNavigateView('home', 'programacion')}
              onExploreSchedules={() => handleNavigateView('home', 'horarios')}
            />

            <CatalogSection
              cohortes={cohortes}
              flyersPorCurso={config.flyersPorCurso}
              onSelectCourse={handleSelectCourse}
            />

            <SchedulesSection
              cohortes={cohortes}
              politicaDominicalActiva={config.politicaDominicalActiva}
              onSelectCourse={(course, cohorteId) => handleSelectCourse(course, cohorteId)}
              onJumpToRecovery={() => handleNavigateView('home', 'recuperacion')}
            />

            <RecoverySection
              politicaDominicalActiva={config.politicaDominicalActiva}
              prefilledCode={recoveryPrefillCode}
              prefilledCourseId={recoveryPrefillCourseId}
              onAddRecoveryToCart={handleAddToCart}
            />
          </>
        )}

        {activeView === 'mis-inscripciones' && (
          <div className="relative z-10">
            <MyEnrollmentsView
              currentUser={currentUser}
              authReady={authReady}
              onSignInGoogle={handleSignInGoogle}
              onSignOut={handleSignOut}
              onBackHome={() => handleNavigateView('home', 'programacion')}
              onStartRecovery={handleStartRecoveryFromEnrollment}
            />
          </div>
        )}

        {activeView === 'admin' && (
          <div className="relative z-10">
            <AdminPanelView
              currentUser={currentUser}
              isAdmin={isAdmin}
              cohortes={cohortes}
              hasFirestoreCohortes={hasFirestoreCohortes}
              config={config}
              driveAccessToken={driveAccessToken}
              onSignInGoogle={handleSignInGoogle}
              onConnectGoogleDrive={handleConnectGoogleDrive}
              onDriveAuthExpired={handleDriveAuthExpired}
              onSignOut={handleSignOut}
              onBackHome={() => handleNavigateView('home', 'inicio')}
            />
          </div>
        )}
      </main>

      <Footer
        customLogoDataUrl={config.logoPersonalizadoDataUrl}
        onNavigateView={handleNavigateView}
      />

      <ScheduleModal
        course={modalCourse}
        cohortes={cohortes}
        preselectedCohorteId={modalCohorteId}
        onClose={() => {
          setModalCourse(null);
          setModalCohorteId(undefined);
        }}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        cohortes={cohortes}
        config={config}
        currentUser={currentUser}
        onClose={() => setCartOpen(false)}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TecciApp />
    </ErrorBoundary>
  );
}
