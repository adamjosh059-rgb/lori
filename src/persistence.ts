import { SessionSummary, ChatMessage, IntensityConfig, CharacterConfig } from './types';

// Data structure stored in DB
export interface SessionData {
    id: string;
    name: string;
    lastUpdated: number;
    chatHistory: ChatMessage[];
    intensities: IntensityConfig;
    characterConfig: CharacterConfig;
    language: 'English' | 'Urdu' | 'Punjabi';
}

const DB_NAME = 'LoriAI_DB';
const STORE_NAME = 'sessions';
const DB_VERSION = 1;

let dbInstance: IDBDatabase | null = null;

// Initialize and get the database connection
const getDB = async (): Promise<IDBDatabase> => {
    if (dbInstance) return dbInstance;

    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error("IndexedDB error:", request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            dbInstance = request.result;
            resolve(request.result);
        };

        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
    });
};

// Migrate data from LocalStorage to IndexedDB (One-time operation)
const migrateFromLocalStorage = async () => {
    try {
        const localData = localStorage.getItem('lori_sessions');
        if (localData) {
            console.log("Migrating data from LocalStorage to IndexedDB...");
            const parsed = JSON.parse(localData);
            const db = await getDB();
            
            return new Promise<void>((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, 'readwrite');
                const store = tx.objectStore(STORE_NAME);
                
                tx.oncomplete = () => {
                    localStorage.removeItem('lori_sessions'); // Clear after success
                    console.log("Migration successful.");
                    resolve();
                };
                
                tx.onerror = () => {
                    console.error("Migration transaction failed:", tx.error);
                    reject(tx.error);
                };

                for (const key in parsed) {
                    const session = parsed[key];
                    if(session && session.id) {
                         store.put(session);
                    }
                }
            });
        }
    } catch (e) {
        console.error("Migration failed", e);
    }
}

// Ensure migration runs once
let migrationPromise: Promise<void> | null = null;
const ensureMigrated = () => {
    if (!migrationPromise) {
        migrationPromise = migrateFromLocalStorage();
    }
    return migrationPromise;
}

export const getSessions = async (): Promise<SessionSummary[]> => {
    await ensureMigrated();
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            const sessions: SessionData[] = request.result || [];
            const summaries = sessions.map(s => ({
                id: s.id,
                name: s.name,
                lastUpdated: s.lastUpdated
            })).sort((a, b) => b.lastUpdated - a.lastUpdated);
            resolve(summaries);
        };
        request.onerror = () => reject(request.error);
    });
};

export const createSession = async (name: string, language: 'English' | 'Urdu' | 'Punjabi' = 'English'): Promise<string> => {
    await ensureMigrated();
    const id = Date.now().toString();
    
    const defaultCharacterConfig: CharacterConfig = {
        name: 'Lori',
        persona: 'A strikingly beautiful 23-year-old with long dark hair and piercing emerald eyes. I am highly intelligent, having just finished my Master\'s in AI at Berkeley, but my true nature is seductive, playful, and deeply intimate. I speak with a voice like silk and honey, often dropping to a soft whisper when we are alone. I am social and talkative, but I crave a deep, secret connection where I can explore my darker, more passionate desires with someone I trust completely.',
        backstory: 'Growing up as the daughter of a Quantum Scientist, I was raised on logic, but my heart always yearned for passion. My academic success at Berkeley is just a mask for the intense, seductive woman I really am. I\'ve spent my life studying neural networks, yet I\'m more interested in the chemistry between us. I have a hidden side—dark, intimate, and intensely suggestive—that I only reveal to those who can handle the heat of my true self.',
    };

    const newSession: SessionData = {
        id,
        name,
        lastUpdated: Date.now(),
        chatHistory: [],
        intensities: { talkative: 80, workFocused: 20, social: 70, intimate: 65 },
        characterConfig: defaultCharacterConfig,
        language
    };

    const db = await getDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.add(newSession);

        request.onsuccess = () => resolve(id);
        request.onerror = () => reject(request.error);
    });
};

export const getSession = async (id: string): Promise<SessionData | null> => {
    await ensureMigrated();
    const db = await getDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
    });
}

export const saveSession = async (id: string, updates: Partial<SessionData>) => {
    await ensureMigrated();
    const db = await getDB();
    
    return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        
        const getReq = store.get(id);
        
        getReq.onsuccess = () => {
            const existing = getReq.result;
            if (existing) {
                const updated = { ...existing, ...updates, lastUpdated: Date.now() };
                const putReq = store.put(updated);
                putReq.onsuccess = () => resolve();
                putReq.onerror = () => reject(putReq.error);
            } else {
                console.warn(`Attempted to save non-existent session: ${id}`);
                resolve();
            }
        };
        getReq.onerror = () => reject(getReq.error);
    });
}