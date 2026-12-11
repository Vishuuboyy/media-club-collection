import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { fetchMyProfile } from '../lib/api.ts';
import type { UserProfile } from '../types.ts';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  accessDeniedError: string | null;
  loading: boolean;
  signingIn: boolean;
  isMainAdmin: boolean;
  isAdmin: boolean;
  isCoordinator: boolean;
  isClubMember: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [accessDeniedError, setAccessDeniedError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  const syncProfile = useCallback(async (fbUser: FirebaseUser | null) => {
    if (!fbUser) {
      setProfile(null);
      setAccessDeniedError(null);
      return;
    }
    try {
      const userProfile = await fetchMyProfile();
      setProfile(userProfile);
      setAccessDeniedError(null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Your account does not have an assigned Media Club role.';
      console.error('Could not load user profile:', error);
      setProfile(null);
      setAccessDeniedError(message);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      await syncProfile(fbUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [syncProfile]);

  const signIn = useCallback(async () => {
    setSigningIn(true);
    try {
      const cred = await signInWithGoogle();
      setFirebaseUser(cred.user);
      await syncProfile(cred.user);
    } finally {
      setSigningIn(false);
    }
  }, [syncProfile]);

  const signOut = useCallback(async () => {
    await logOut();
    setFirebaseUser(null);
    setProfile(null);
    setAccessDeniedError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    await syncProfile(auth.currentUser);
  }, [syncProfile]);

  const isMainAdmin = Boolean(profile?.isPrimaryManager);
  const isAdmin = profile?.role === 'admin' || isMainAdmin;
  const isCoordinator = profile?.role === 'coordinator';
  const isClubMember = Boolean(
    profile && (profile.role === 'admin' || profile.role === 'coordinator' || profile.role === 'member'),
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        accessDeniedError,
        loading,
        signingIn,
        isMainAdmin,
        isAdmin,
        isCoordinator,
        isClubMember,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
