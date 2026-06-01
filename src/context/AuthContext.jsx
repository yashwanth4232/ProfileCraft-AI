import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, hasFirebaseConfig } from '../config/firebase';
import { AuthContext } from './authContext';
const USER_STORAGE_KEY = 'profilecraft:user';

function mapFirebaseUser(user) {
  if (!user) return null;

  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    createdAt: user.metadata?.creationTime ?? new Date().toISOString(),
  };
}

function persistUser(user) {
  if (!user) {
    localStorage.removeItem(USER_STORAGE_KEY);
    return;
  }

  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return undefined;
    }

    return onAuthStateChanged(auth, (firebaseUser) => {
      const storedUser = mapFirebaseUser(firebaseUser);
      setUser(storedUser);
      persistUser(storedUser);
      setLoading(false);
    });
  }, []);

  const signInWithGoogle = async () => {
    if (!auth || !hasFirebaseConfig) {
      throw new Error('Firebase is not configured. Add your VITE_FIREBASE_* values first.');
    }

    const result = await signInWithPopup(auth, googleProvider);
    const storedUser = mapFirebaseUser(result.user);
    setUser(storedUser);
    persistUser(storedUser);
    return storedUser;
  };

  const logout = async () => {
    if (auth) {
      await signOut(auth);
    }

    setUser(null);
    persistUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      signInWithGoogle,
      logout,
      hasFirebaseConfig,
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
