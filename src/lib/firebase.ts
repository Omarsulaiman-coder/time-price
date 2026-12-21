import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
] as const;

const provider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
// Strictly in-memory token caches (never persisted in localStorage or sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
let cachedJwtAccessToken: string | null = null;
let cachedJwtRefreshToken: string | null = null;

export function setJwtSession(accessToken: string | null, refreshToken: string | null = null) {
  cachedJwtAccessToken = accessToken;
  cachedJwtRefreshToken = refreshToken;
}

export function getJwtRefreshToken(): string | null {
  return cachedJwtRefreshToken;
}

export function getWorkspaceAccessToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export function clearAllInMemoryTokens() {
  cachedWorkspaceAccessToken = null;
  cachedJwtAccessToken = null;
  cachedJwtRefreshToken = null;
}

export const initFirebaseAuth = (
  onFirebaseUser?: (user: User, workspaceToken: string | null) => void,
  onSignedOut?: () => void,
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (onFirebaseUser) onFirebaseUser(user, cachedWorkspaceAccessToken);
    } else if (!isSigningIn && !cachedJwtAccessToken) {
      cachedWorkspaceAccessToken = null;
      if (onSignedOut) onSignedOut();
    }
  });
};

export async function googleSignIn(): Promise<{
  user: User;
  idToken: string;
  workspaceAccessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const workspaceAccessToken = credential?.accessToken ?? '';
    const idToken = await result.user.getIdToken();
    cachedWorkspaceAccessToken = workspaceAccessToken || null;
    cachedJwtAccessToken = null;
    cachedJwtRefreshToken = null;
    return { user: result.user, idToken, workspaceAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function connectWorkspaceWithGoogle(): Promise<string> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Workspace permission token was not returned.');
    }
    cachedWorkspaceAccessToken = credential.accessToken;
    return cachedWorkspaceAccessToken;
  } finally {
    isSigningIn = false;
  }
}

export async function getActiveBackendBearerToken(): Promise<string | null> {
  if (cachedJwtAccessToken) {
    return cachedJwtAccessToken;
  }
  await auth.authStateReady();
  if (auth.currentUser) {
    return auth.currentUser.getIdToken();
  }
  return null;
}

export async function signOutCompletely(): Promise<void> {
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } finally {
    clearAllInMemoryTokens();
  }
}
