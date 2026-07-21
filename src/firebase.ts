import { initializeApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDocFromServer, 
  onSnapshot, 
  setDoc, 
  updateDoc 
} from 'firebase/firestore';
import { SensorData, ControlData, Thresholds } from './types';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase safely
let app: any;
let db: any;
let auth: any;
let isMockFirebase = false;

try {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== 'mock-api-key-for-compilation-only') {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }
    db = getFirestore(app);
    auth = getAuth(app);
    console.log('Firebase initialized successfully with real credentials.');
  } else {
    throw new Error('Using placeholder configuration');
  }
} catch (e) {
  console.warn('Firebase real-initialize failed, using developer mock fallback:', e);
  isMockFirebase = true;
  app = {};
  db = {};
  auth = {
    currentUser: null,
    onAuthStateChanged: (cb: any) => {
      // Return unauthenticated by default so they see Landing Page
      setTimeout(() => cb(null), 100);
      return () => {};
    },
    signOut: async () => {
      auth.currentUser = null;
      return Promise.resolve();
    }
  };
}

export { app, db, auth, isMockFirebase };

// 🤝 User Authentication Operations
export async function googleSignIn() {
  if (isMockFirebase) {
    // Simulate google sign in popup
    const mockUser = {
      uid: 'demo_user_123',
      displayName: 'Sri Lankan Cultivator',
      email: 'cultivator@greenhouse.lk',
      photoURL: null,
    };
    return Promise.resolve(mockUser);
  }
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function getAccessToken() {
  if (isMockFirebase) {
    return Promise.resolve('mock_access_token_123');
  }
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

export async function registerUser(email: string, pass: string) {
  if (isMockFirebase) {
    const mockUserCredential = {
      user: {
        uid: 'demo_' + Date.now(),
        email,
        displayName: 'New Chilli Grower',
        photoURL: null,
      }
    };
    return Promise.resolve(mockUserCredential);
  }
  return createUserWithEmailAndPassword(auth, email, pass);
}

export async function loginUser(email: string, pass: string) {
  if (isMockFirebase) {
    const mockUserCredential = {
      user: {
        uid: 'demo_user_123',
        email,
        displayName: 'Green Chilli Cultivator (Demo)',
        photoURL: null,
      }
    };
    return Promise.resolve(mockUserCredential);
  }
  return signInWithEmailAndPassword(auth, email, pass);
}

// 📡 real-time Firestore database hooks
export function onSensorChange(callback: (data: Partial<SensorData> | null) => void) {
  if (isMockFirebase) {
    // Simulated updates are handled locally in App.tsx interval
    return () => {};
  }
  const sensorDocRef = doc(db, 'sensors', 'current');
  return onSnapshot(sensorDocRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data() as Partial<SensorData>);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error('Firestore sensors subscription error:', error);
  });
}

export function onControlChange(callback: (data: Partial<ControlData> | null) => void) {
  if (isMockFirebase) {
    return () => {};
  }
  const controlDocRef = doc(db, 'controls', 'current');
  return onSnapshot(controlDocRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data() as Partial<ControlData>);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error('Firestore controls subscription error:', error);
  });
}

export async function updateSensorNode(data: Partial<SensorData>) {
  if (isMockFirebase) return Promise.resolve();
  try {
    const sensorDocRef = doc(db, 'sensors', 'current');
    await setDoc(sensorDocRef, data, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sensors/current');
  }
}

export async function updateControlNode(data: Partial<ControlData>) {
  if (isMockFirebase) return Promise.resolve();
  try {
    const controlDocRef = doc(db, 'controls', 'current');
    await setDoc(controlDocRef, data, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'controls/current');
  }
}

export function onThresholdChange(callback: (data: Partial<Thresholds> | null) => void) {
  if (isMockFirebase) {
    return () => {};
  }
  const thresholdDocRef = doc(db, 'thresholds', 'current');
  return onSnapshot(thresholdDocRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data() as Partial<Thresholds>);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error('Firestore thresholds subscription error:', error);
  });
}

export async function updateThresholdNode(data: Partial<Thresholds>) {
  if (isMockFirebase) return Promise.resolve();
  try {
    const thresholdDocRef = doc(db, 'thresholds', 'current');
    await setDoc(thresholdDocRef, data, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'thresholds/current');
  }
}


// Define OperationType and Error Handling
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || 'anonymous',
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || false,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
