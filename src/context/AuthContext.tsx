import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { fetchMyProfile } from '../lib/api.ts';
import type { UserProfile } from '../types.ts';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  signingIn: boolean;
  isAdmin: boolean;
  isClubMember: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  const syncProfile = useCallback(async (fbUser: FirebaseUser | null) => {
    if (!fbUser) {
      setProfile(null);
      return;
    }
    try {
      const userProfile = await fetchMyProfile();
      setProfile(userProfile);
    } catch (error) {
      console.error('Could not load user profile:', error);
      setProfile(null);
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
  }, []);

  const refreshProfile = useCallback(async () => {
    await syncProfile(auth.currentUser);
  }, [syncProfile]);

  const isAdmin = profile?.role === 'admin';
  const isClubMember = Boolean(profile?.isClubMember || profile?.role === 'admin');

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        signingIn,
        isAdmin,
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
