
// import { create } from 'zustand';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { AppState } from 'react-native';
// import NetInfo from '@react-native-community/netinfo';
// import { supabase } from '../config/supabaseConfig';
// import { checkProfileComplete, checkUserCollegeSelection } from '../hooks/profiles';
// import { db } from '../config/firebaseConfig';
// import { doc, setDoc } from 'firebase/firestore';

// // Firebase setup with error handling
// let firebaseDb = null;
// try {
//   firebaseDb = db;
//   console.log('✅ Firebase DB loaded');
// } catch (err) {
//   console.warn('⚠️ Firebase not available');
// }

// const AUTH_KEY = 'AUTH_STATE';

// // Test account configuration
// const TEST_ACCOUNT = {
//   email: 'tt0234240@gmail.com',
//   id: 'a7379eb3-e27e-4a37-9f6e-34501ac9f6a1',
//   userData: {
//     id: 'a7379eb3-e27e-4a37-9f6e-34501ac9f6a1',
//     email: 'tt0234240@gmail.com',
//     full_name: 'Vinnotha',
//     username: 'vinnu',
//     college: 'chainatya bharathi institute of technolofy',
//     branch: 'Computer Science',
//     passout_year: 2024,
//     bio: 'This is demo bioo',
//     profile_image: null,
//     created_at: new Date().toISOString(),
//     updated_at: new Date().toISOString(),
//   }
// };

// export const useAuthStore = create((set, get) => {
//   const loggedSet = async (newState) => {
//     const currentState = get();
//     const nextState = typeof newState === 'function' ? newState(currentState) : newState;
    
//     // Update Zustand state
//     set(nextState);
    
//     // Save to AsyncStorage
//     try {
//       const stateToStore = {
//         isAuthenticated: nextState.isAuthenticated,
//         user: nextState.user,
//         isProfileComplete: nextState.isProfileComplete,
//         isCollegeSelected: nextState.isCollegeSelected,
//         lastUpdated: new Date().toISOString(),

//       };
      
//       await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(stateToStore));
//       console.log('💾 Auth state saved to AsyncStorage');
//     } catch (error) {
//       console.warn('⚠️ Failed to save auth state:', error);
//     }
//   };

//   const updateFirebaseStatus = async (userId, isOnline) => {
//     if (!firebaseDb || !userId) return;
//     try {
//       const userRef = doc(firebaseDb, 'users', userId);
//       await setDoc(userRef, {
//         isOnline,
//         lastSeen: new Date(),
//       }, { merge: true });
//     } catch (e) {
//       console.warn('Firebase status update failed:', e.message);
//     }
//   };

//   const isTestAccount = (email) => {
//     return email?.toLowerCase().trim() === TEST_ACCOUNT.email.toLowerCase();
//   };

//   const createTestUser = () => {
//     const testUserData = {
//       ...TEST_ACCOUNT.userData,
//       // Ensure all required fields are present
//       fullName: TEST_ACCOUNT.userData.full_name,
//       about: TEST_ACCOUNT.userData.bio,
//       user_name: TEST_ACCOUNT.userData.username,
//       branch: TEST_ACCOUNT.userData.branch,
//       passoutYear: TEST_ACCOUNT.userData.passout_year,
//       displayName: TEST_ACCOUNT.userData.full_name,
//     };

//     console.log('🧪 Creating test user with data:', testUserData);
//     return testUserData;
//   };

//   const handleTestAccountAuth = async (email) => {
//     try {
//       console.log('🧪 Handling test account authentication for:', email);
      
//       const testUser = createTestUser();
      
//       await loggedSet({
//         isAuthenticated: true,
//         user: testUser,
//         isProfileComplete: true,
//         isCollegeSelected: true,
//         isInitialized: true,
//         loading: false,
//       });

//       // Update Firebase status for test user
//       try {
//         await updateFirebaseStatus(testUser.id, true);
//       } catch (firebaseError) {
//         console.warn('⚠️ Firebase update failed for test user:', firebaseError);
//       }

//       // Initialize groups for test user (if any)
//       if (testUser.groups && testUser.groups.length > 0) {
//         try {
//           const { useGroupStore } = await import('./useGroupStore');
//           const { initializeGroups } = useGroupStore.getState();
//           await initializeGroups(testUser.groups);
//           console.log('✅ Test user groups initialized successfully');
//         } catch (groupError) {
//           console.warn('⚠️ Failed to initialize test user groups:', groupError);
//         }
//       }

//       console.log('✅ Test account authenticated successfully');
//       return true;
//     } catch (error) {
//       console.error('❌ Test account auth failed:', error);
//       return false;
//     }
//   };

//   const checkSessionAndUpdate = async () => {
//     try {
//       console.log('🔍 Checking session...');
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;
      
//       if (!userId) {
//         console.log('❌ No valid session found');
//         await loggedSet({ 
//           isAuthenticated: false, 
//           user: null,
//           isProfileComplete: false,
//           isCollegeSelected: false 
//         });
//         return;
//       }

//       // Check if this is a test account session
//       if (isTestAccount(session.user.email)) {
//         console.log('🧪 Test account session detected');
//         await handleTestAccountAuth(session.user.email);
//         return;
//       }

//       console.log('✅ Valid session found, fetching user data...');
//       const { data, error } = await supabase
//         .from('users')
//         .select(`*, streak:streaks(*)`)
//         .eq('id', userId)
//         .single();
  
//       if (error) {
//         console.error('❌ Failed to fetch user:', error);
//         await loggedSet({ 
//           isAuthenticated: false, 
//           user: null,
//           isProfileComplete: false,
//           isCollegeSelected: false 
//         });
//         return;
//       }

//       console.log('📋 Checking profile completion...');
//       const profileComplete = await checkProfileComplete(userId);
//       const collegeSelected = await checkUserCollegeSelection(userId);

//       console.log('✅ Session validated successfully');
//       await loggedSet({
//         isAuthenticated: true,
//         user: {
//           ...data,
//           id: userId,
//           fullName: data.full_name,
//           profileImage: data.profile_image,
//           photoURL: data.profile_image,
//           about: data.bio,
//           passoutYear: data.passout_year,
//         },
//         isProfileComplete: profileComplete,
//         isCollegeSelected: collegeSelected,
//       });

//       updateFirebaseStatus(userId, true);
      
//       // Initialize groups if user has groups
//       if (data.groups && data.groups.length > 0) {
//         try {
//           const { useGroupStore } = await import('./useGroupStore');
//           const { initializeGroups } = useGroupStore.getState();
//           await initializeGroups(data.groups);
//           console.log('✅ Groups initialized successfully');
//         } catch (groupError) {
//           console.warn('⚠️ Failed to initialize groups:', groupError);
//         }
//       }
//     } catch (error) {
//       console.error('❌ Session check failed:', error);
//       await loggedSet({ 
//         isAuthenticated: false, 
//         user: null,
//         isProfileComplete: false,
//         isCollegeSelected: false 
//       });
//     }
//   };

//   // Listeners
//   let refreshInterval;
//   let appStateListener;
//   let netInfoUnsubscribe;
//   let authStateListener;

//   return {
//     // State
//     user: null,
//     isAuthenticated: undefined,
//     isProfileComplete: false,
//     isCollegeSelected: false,
//     isInitialized: false,
//     loading: true,

//     // Test account helpers
//     isTestAccount,
//     handleTestAccountAuth,

//     // Actions
//     initialize: async () => {
//       try {
//         console.log('🚀 Initializing auth store...');
//         set({ loading: true });
        
//         // Try to restore from AsyncStorage first
//         const cached = await AsyncStorage.getItem(AUTH_KEY);
//         if (cached) {
//           try {
//             const cachedState = JSON.parse(cached);
//             console.log('📱 Restored from AsyncStorage:', {
//               isAuthenticated: cachedState.isAuthenticated,
//               hasUser: !!cachedState.user,
//               isProfileComplete: cachedState.isProfileComplete,
//               isCollegeSelected: cachedState.isCollegeSelected ,
//               userId: cachedState.user?.id
//             });
            
//             // Set initial state from cache
//             set({
//               isAuthenticated: cachedState.isAuthenticated,
//               user: cachedState.user,
//               isProfileComplete: cachedState.isProfileComplete || false,
//               isCollegeSelected: cachedState.isCollegeSelected || false,
//               isInitialized: true,
//               loading: false
//             });
            
//             // If was authenticated, verify session in background
//             if (cachedState.isAuthenticated && cachedState.user) {
//               // For test accounts, don't verify session - just update Firebase status
//               if (cachedState.user?.id === TEST_ACCOUNT.id) {
//                 console.log('🧪 Test account found in cache, updating Firebase status');
//                 updateFirebaseStatus(cachedState.user.id, true);
//               } else {
//                 checkSessionAndUpdate();
//               }
//             }
//           } catch (parseError) {
//             console.warn('⚠️ Failed to parse cached auth state:', parseError);
//             await AsyncStorage.removeItem(AUTH_KEY);
//             set({ 
//               isAuthenticated: false, 
//               user: null, 
//               isInitialized: true,
//               loading: false 
//             });
//           }
//         } else {
//           console.log('📱 No cached state, checking current session...');
//           await checkSessionAndUpdate();
//           set(prev => ({ ...prev, isInitialized: true, loading: false }));
//         }

//         // Set up listeners
//         console.log('🔗 Setting up auth listeners...');

//         // Auth state changes
//         const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
//           console.log('🔐 Auth state changed:', event);
//           let hasHandledAuth = false;

//           if (event === 'SIGNED_OUT') {
//             await loggedSet({ 
//               isAuthenticated: false, 
//               user: null,
//               isProfileComplete: false,
//               isCollegeSelected: false 
//             });
//           } else if (event === 'SIGNED_IN' && session?.user && !hasHandledAuth) {
//             // Check if it's a test account
//               hasHandledAuth = true;
          

             
            
//             if (isTestAccount(session.user.email )) {
//               await handleTestAccountAuth(session.user.email);
//             } else {
//               await checkSessionAndUpdate();
//             }
//           }
//         });
//         authStateListener = subscription;

//         // App state changes
//         appStateListener = AppState.addEventListener('change', (state) => {
//           const currentUser = get().user;
//           if (state === 'active' && currentUser) {
//             console.log('📱 App became active, refreshing session');
//             // Don't refresh session for test accounts
//             if (currentUser.id !== TEST_ACCOUNT.id) {
//               checkSessionAndUpdate();
//             } else {
//               updateFirebaseStatus(currentUser.id, true);
//             }
//           } else if (state === 'background' && currentUser) {
//             console.log('📱 App went to background');
//             updateFirebaseStatus(currentUser.id, false);
//             checkSessionAndUpdate()
//           }
//         });

//         // Network state changes
//         netInfoUnsubscribe = NetInfo.addEventListener((state) => {
//           const currentUser = get().user;
//           if (state.isConnected && currentUser && currentUser.id !== TEST_ACCOUNT.id) {
//             console.log('🌐 Network connected, attempting session restoration...');
//             checkSessionAndUpdate();
//           } else if (state.isConnected && currentUser?.id === TEST_ACCOUNT.id) {
//             console.log('🌐 Network connected for test account, updating Firebase status');
//             updateFirebaseStatus(currentUser.id, true);
//           } else {
//             console.log('⚠️ Network disconnected. Will retry session restoration when back online.');
//           }
//         });

//         // Periodic refresh (skip for test accounts)
//         refreshInterval = setInterval(() => {
//           const currentUser = get().user;
//           if (currentUser && get().isAuthenticated && currentUser.id !== TEST_ACCOUNT.id) {
//             checkSessionAndUpdate();
//           }
//         }, 5 * 60 * 1000); // 5 minutes

//         console.log('✅ Auth store initialized successfully');
//       } catch (error) {
//         console.error('❌ Auth store initialization failed:', error);
//         set({ 
//           isAuthenticated: false, 
//           user: null, 
//           isInitialized: true,
//           loading: false 
//         });
//       }
//     },

//     // Fixed logout function
//     logout: async () => {
//       try {
//         console.log('👋 Logging out...');
//         const userId = get().user?.id;
        
//         // Update Firebase status before signing out
//         if (userId) {
//           try {
//             await updateFirebaseStatus(userId, false);
//           } catch (firebaseError) {
//             console.warn('⚠️ Firebase status update failed:', firebaseError);
//           }
//         }
        
//         // Only sign out from Supabase if it's not a test account
//         if (userId !== TEST_ACCOUNT.id) {
//           const { error } = await supabase.auth.signOut();
//           if (error) {
//             console.error('❌ Supabase signout error:', error);
//           }
//         } else {
//           console.log('🧪 Test account logout - skipping Supabase signout');
//         }
        
//         // Clear AsyncStorage
//         try {
//           await AsyncStorage.removeItem(AUTH_KEY);
//         } catch (storageError) {
//           console.warn('⚠️ AsyncStorage clear failed:', storageError);
//         }
        
//         // Clear state
//         await loggedSet({ 
//           user: null, 
//           isAuthenticated: false,
//           isProfileComplete: false,
//           isCollegeSelected: false
//         });

//         console.log('✅ Logged out successfully');
//       } catch (error) {
//         console.error('❌ Logout failed:', error);
        
//         // Force clear state even if logout fails
//         await loggedSet({ 
//           user: null, 
//           isAuthenticated: false,
//           isProfileComplete: false,
//           isCollegeSelected: false
//         });
        
//         try {
//           await AsyncStorage.removeItem(AUTH_KEY);
//         } catch (storageError) {
//           console.warn('⚠️ Fallback AsyncStorage clear failed:', storageError);
//         }
//       }
//     },

//     // Manual refresh
//     refresh: () => {
//       const currentUser = get().user;
//       if (currentUser?.id === TEST_ACCOUNT.id) {
//         console.log('🧪 Skipping refresh for test account');
//         return Promise.resolve();
//       }
//       return checkSessionAndUpdate();
//     },

//     // Update profile completion status
//     updateProfileComplete: async (isComplete) => {
//       console.log('📝 Updating profile completion status:', isComplete);
//       const currentState = get();
//       await loggedSet({
//         ...currentState,
//         isProfileComplete: isComplete
//       });
//     },

//     // Update college selection status
//     updateCollegeSelected: async (isSelected) => {
//       console.log('🎓 Updating college selection status:', isSelected);
//       const currentState = get();
//       await loggedSet({
//         ...currentState,
//         isCollegeSelected: isSelected
//       });
//     },

//     // Update user details
//     updateUserDetails: async (userData) => {
//       console.log('👤 Updating user details');
//       const currentState = get();
//       await loggedSet({
//         ...currentState,
//         user: {
//           ...currentState.user,
//           ...userData
//         }
//       });
//     },

//     // Update user profile (for onboarding completion)
//     updateUserProfile: async (profileData) => {
//       try {
//         console.log('📝 Updating user profile:', profileData);
//         const currentUser = get().user;
    
//         if (!currentUser?.id) {
//           console.error('❌ No user ID found');
//           return false;
//         }

//         // Handle test account updates locally only
//         if (currentUser.id === TEST_ACCOUNT.id) {
//           console.log('🧪 Updating test account profile locally');
//           await loggedSet({
//             ...get(),
//             user: {
//               ...currentUser,
//               ...profileData,
//               fullName: profileData.full_name || profileData.fullName || currentUser.fullName,
//               profileImage: profileData.profile_image || profileData.profileImage || currentUser.profileImage,
//               about: profileData.bio || profileData.about || currentUser.about,
//               passoutYear: profileData.passout_year || profileData.passoutYear || currentUser.passoutYear,
//             },
//             isProfileComplete: true,
//             isCollegeSelected: !!profileData.college || get().isCollegeSelected,
//           });
//           return true;
//         }
    
//         // Regular user profile update logic
//         const updateData = {
//           ...profileData,
//           college: typeof profileData.college === 'string' ? profileData.college : (profileData.college?.name || ''),
//           interests: Array.isArray(profileData.interests) ? profileData.interests : [],
//           full_name: profileData.full_name || profileData.fullName,
//           profile_image: profileData.profile_image || profileData.profileImage,
//           bio: profileData.bio || profileData.about,
//           passout_year: profileData.passout_year,
//           username: profileData.username?.toLowerCase().trim(),
//           updated_at: new Date(),
//         };
        
//         Object.keys(updateData).forEach(key => {
//           if (updateData[key] === undefined || updateData[key] === null) {
//             delete updateData[key];
//           }
//         });
        
//         console.log('Update Data for Supabase:', updateData);
    
//         const { data, error } = await supabase
//           .from('users')
//           .update(updateData)
//           .eq('id', currentUser.id)
//           .select()
//           .single();
    
//         if (error) {
//           console.error('❌ Profile update failed:', error.message);
//           return false;
//         }
    
//         console.log('✅ Profile updated successfully');
    
//         // Update local state
//         await loggedSet({
//           ...get(),
//           user: {
//             ...currentUser,
//             ...data,
//             fullName: data.full_name,
//             profileImage: data.profile_image,
//             photoURL: data.profile_image,
//             about: data.bio,
//             passoutYear: data.passout_year,
//           },
//           isProfileComplete: true,
//           isCollegeSelected: !!data.college,
//         });
    
//         return true;
//       } catch (error) {
//         console.error('❌ Profile update error:', error.message);
//         return false;
//       }
//     },

//     // Cleanup
//     cleanup: () => {
//       console.log('🧹 Cleaning up auth store...');
//       if (refreshInterval) {
//         clearInterval(refreshInterval);
//       }
//       if (appStateListener) {
//         appStateListener.remove();
//       }
//       if (netInfoUnsubscribe) {
//         netInfoUnsubscribe();
//       }
//       if (authStateListener) {
//         authStateListener.unsubscribe();
//       }
//     }
//   };
// });

// stores/useAuthStore.jsx
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '../config/supabaseConfig';
import { checkProfileComplete, checkUserCollegeSelection } from '../hooks/profiles';
import { db } from '../config/firebaseConfig';
import { doc, setDoc } from 'firebase/firestore';

// -------------------- Constants / Keys --------------------
const AUTH_KEY = 'auth_state';
const USERS_CACHE_KEY = 'kliqq_users_cache';
const USERS_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

// -------------------- MMKV Primary Storage --------------------
const mmkv = new MMKV({ id: 'kliqq-app-storage' });

const mmkvAdapter = {
  getItem: (name) => {
    const value = mmkv.getString(name);
    return value ? JSON.parse(value) : null;
  },
  setItem: (name, value) => {
    mmkv.set(name, JSON.stringify(value));
  },
  removeItem: (name) => {
    mmkv.delete(name);
  },
};

// -------------------- Dual-Storage Helpers (MMKV + AsyncStorage) --------------------
const dualStorage = {
  // writes to MMKV then AsyncStorage (backup)
  set: async (key, obj) => {
    try { mmkvAdapter.setItem(key, obj); } catch (e) { console.warn('MMKV set fail:', e?.message); }
    try { await AsyncStorage.setItem(key, JSON.stringify(obj)); } catch (e) { console.warn('AsyncStorage set fail:', e?.message); }
  },
  // MMKV first, then AsyncStorage; if from Async, rehydrate MMKV
  get: async (key) => {
    try {
      const fromMMKV = mmkvAdapter.getItem(key);
      if (fromMMKV) return fromMMKV;
    } catch (e) { console.warn('MMKV get fail:', e?.message); }

    try {
      const fromAsyncStr = await AsyncStorage.getItem(key);
      if (fromAsyncStr) {
        const parsed = JSON.parse(fromAsyncStr);
        try { mmkvAdapter.setItem(key, parsed); } catch {}
        return parsed;
      }
    } catch (e) { console.warn('AsyncStorage get fail:', e?.message); }

    return null;
  },
  // remove from both
  remove: async (key) => {
    try { mmkvAdapter.removeItem(key); } catch {}
    try { await AsyncStorage.removeItem(key); } catch {}
  },
};

// -------------------- Firebase (safe) --------------------
let firebaseDb = null;
try {
  firebaseDb = db;
  console.log('✅ Firebase DB loaded');
} catch {
  console.warn('⚠️ Firebase not available');
}

// -------------------- Store --------------------
export const useAuthStore = create(
  persist(
    (set, get) => {
      // volatile handles
      let refreshInterval;
      let authStateListener;
      let appStateListener;
      let netInfoUnsubscribe;
      let refreshTimeoutId;

      // -------- Utilities --------
      const setLogged = async (next) => {
        const prev = get();
        const nextState = typeof next === 'function' ? next(prev) : next;
        set(nextState);
        // Keep a durable backup of critical auth slices
        try {
          await dualStorage.set(AUTH_KEY, {
            user: nextState.user,
            isAuthenticated: nextState.isAuthenticated,
            isProfileComplete: nextState.isProfileComplete,
            isCollegeSelected: nextState.isCollegeSelected,
          });
        } catch {}
        console.log('💾 State updated + backed up');
      };

      const updateFirebaseStatus = async (userId, isOnline) => {
        if (!firebaseDb || !userId) return;
        try {
          const userRef = doc(firebaseDb, 'users', userId);
          await setDoc(
            userRef,
            { isOnline, lastSeen: new Date() },
            { merge: true }
          );
        } catch (e) {
          console.warn('Firebase status update failed:', e?.message);
        }
      };

      const scheduleTokenRefresh = (session) => {
        try {
          if (!session?.expires_at) return;
          if (refreshTimeoutId) clearTimeout(refreshTimeoutId);

          const msUntilExpiry = session.expires_at * 1000 - Date.now();
          const refreshIn = Math.max(msUntilExpiry - 60 * 1000, 10 * 1000); // refresh 1 minute early (min 10s)

          console.log(`⏳ Scheduling token refresh in ~${Math.round(refreshIn / 1000)}s`);
          refreshTimeoutId = setTimeout(async () => {
            try {
              console.log('🔄 Refreshing Supabase session...');
              await supabase.auth.refreshSession();
              await checkSessionAndUpdate(); // refresh user data too
            } catch (e) {
              console.warn('Token refresh failed:', e?.message);
            }
          }, refreshIn);
        } catch (e) {
          console.warn('scheduleTokenRefresh error:', e?.message);
        }
      };

      const checkSessionAndUpdate = async () => {
        try {
          const isOnline = get().isOnline;
          console.log('🔍 Checking session...', isOnline ? '(online)' : '(offline)');

          // If offline, don't flip user to logged-out; rely on persisted copy
          if (!isOnline) {
            const backup = await dualStorage.get(AUTH_KEY);
            if (backup?.isAuthenticated && backup?.user) {
              // Re-apply cached auth slice into memory
              set(state => ({
                ...state,
                isAuthenticated: true,
                user: backup.user,
                isProfileComplete: backup.isProfileComplete ?? state.isProfileComplete,
                isCollegeSelected: backup.isCollegeSelected ?? state.isCollegeSelected,
              }));
            }
            return;
          }

          const { data: { session }, error: sessErr } = await supabase.auth.getSession();
          if (sessErr) throw sessErr;

          const userId = session?.user?.id;
          if (!userId) {
            console.log('❌ No valid session (online)');
            await setLogged({
              isAuthenticated: false,
              user: null,
              isProfileComplete: false,
              isCollegeSelected: false,
            });
            return;
          }

          scheduleTokenRefresh(session);

          console.log('✅ Session found, fetching user...');
          const { data, error } = await supabase
            .from('users')
            .select(`*, streak:streaks(*)`)
            .eq('id', userId)
            .single();

          if (error) throw error;

          const [profileComplete, collegeSelected] = await Promise.all([
            checkProfileComplete(userId),
            checkUserCollegeSelection(userId),
          ]);

          await setLogged({
            isAuthenticated: true,
            user: {
              ...data,
              id: userId,
              fullName: data.full_name,
              profileImage: data.profile_image,
              photoURL: data.profile_image,
              about: data.bio,
              passoutYear: data.passout_year,
            },
            isProfileComplete: profileComplete,
            isCollegeSelected: collegeSelected,
          });

          updateFirebaseStatus(userId, true);
        } catch (error) {
          // If request failed due to connectivity, keep existing user
          const isOnline = get().isOnline;
          if (!isOnline) {
            console.log('⚠️ Session check skipped (offline).');
            return;
          }
          console.error('❌ Session check failed:', error);
          await setLogged({
            isAuthenticated: false,
            user: null,
            isProfileComplete: false,
            isCollegeSelected: false,
          });
        }
      };

      // -------- Users cache (dual-storage + Supabase last resort) --------
      const readUsersCache = async () => {
        // MMKV first
        try {
          const mmkvStr = mmkv.getString(USERS_CACHE_KEY);
          if (mmkvStr) return JSON.parse(mmkvStr);
        } catch {}
        // AsyncStorage fallback
        try {
          const asStr = await AsyncStorage.getItem(USERS_CACHE_KEY);
          if (asStr) return JSON.parse(asStr);
        } catch {}
        return null;
      };

      const writeUsersCache = async (payload) => {
        try { mmkv.set(USERS_CACHE_KEY, JSON.stringify(payload)); } catch {}
        try { await AsyncStorage.setItem(USERS_CACHE_KEY, JSON.stringify(payload)); } catch {}
      };

      const clearUsersCache = async () => {
        try { mmkv.delete(USERS_CACHE_KEY); } catch {}
        try { await AsyncStorage.removeItem(USERS_CACHE_KEY); } catch {}
      };

      // -------- Enhanced Logout Function --------
    // stores/useAuthStore.jsx
let isLoggingOut = false;

const enhancedLogout = async () => {
  if (isLoggingOut) {
    console.log('⚠️ Logout already in progress');
    return false;
  }
  
  try {
    isLoggingOut = true;
    console.log('👋 Enhanced logout initiated...');
    
    const userId = get().user?.id;
    
    // 1. Immediately clear sensitive state (most important)
    await setLogged({
      user: null,
      isAuthenticated: false,
      isProfileComplete: false,
      isCollegeSelected: false,
    });
    
    // 2. Sign out from Supabase (triggers auth state change)
    try { 
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase signout warning:', e?.message);
    }
    
    // 3. Background cleanup (non-blocking)
    setTimeout(async () => {
      try {
        // Clear storage (can happen in background)
        await Promise.allSettled([
          dualStorage.remove(AUTH_KEY),
          clearUsersCache(),
        ]);
        
        // Clear other cached data
        const storageKeys = [
          'chat_store_state',
          'unread_store_state',
          'post_cache',
          'user_preferences'
        ];
        
        await Promise.allSettled(
          storageKeys.map(async (key) => {
            try { mmkv.delete(key); } catch {}
            try { await AsyncStorage.removeItem(key); } catch {}
          })
        );

        // Clear timers
        if (refreshTimeoutId) clearTimeout(refreshTimeoutId);
        if (refreshInterval) clearInterval(refreshInterval);

        // Clear memory cache
        set({ cachedUsers: [] });

        console.log('✅ Background cleanup completed');
      } catch (error) {
        console.error('❌ Background cleanup failed:', error);
        // Non-critical error - we're already logged out
      }
    }, 0); // Process in next event loop
    
    return true;
  } catch (error) {
    console.error('❌ Logout failed:', error);
    // Ensure state is reset even on error
    await setLogged({
      user: null,
      isAuthenticated: false,
      isProfileComplete: false,
      isCollegeSelected: false,
    });
    return false;
  } finally {
    isLoggingOut = false;
  }
};
      // -------- Public store --------
      return {
        // State
        user: null,
        isAuthenticated: undefined,
        isProfileComplete: false,
        isCollegeSelected: false,
        isInitialized: false,
        loading: true,
        cachedUsers: [],
        isOnline: true,

        // ---------- Lifecycle ----------
        initialize: async () => {
          try {
            console.log('🚀 Initializing auth store...');
            set({ loading: true });

            // Restore from storage (MMKV → AsyncStorage)
            const restored = await dualStorage.get(AUTH_KEY);
            if (restored?.isAuthenticated && restored?.user) {
              set(state => ({
                ...state,
                isAuthenticated: true,
                user: restored.user,
                isProfileComplete: restored.isProfileComplete ?? state.isProfileComplete,
                isCollegeSelected: restored.isCollegeSelected ?? state.isCollegeSelected,
              }));
            }

            // Initial connectivity
            try {
              const net = await NetInfo.fetch();
              set({ isOnline: !!net.isConnected });
            } catch {}

            // Verify/refresh session (will be no-op if offline)
            await checkSessionAndUpdate();

            set(prev => ({ ...prev, isInitialized: true, loading: false }));

            // Supabase auth realtime (global logout / login)
            const { data: { subscription } } = supabase.auth.onAuthStateChange(
              async (event, session) => {
                console.log('🔐 Auth event:', event);
                if (event === 'SIGNED_OUT' && !isLoggingOut) {
                  await enhancedLogout(); // Use enhanced logout
                } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
                  scheduleTokenRefresh(session);
                  await checkSessionAndUpdate();
                }
              }
            );
            authStateListener = subscription;

            // AppState: when app becomes active, recheck network + session
            appStateListener = AppState.addEventListener('change', async (state) => {
              if (state === 'active') {
                try {
                  const net = await NetInfo.fetch();
                  set({ isOnline: !!net.isConnected });
                } catch {}
                if (get().user) {
                  await checkSessionAndUpdate();
                }
              } else if (state === 'background' && get().user?.id) {
                updateFirebaseStatus(get().user.id, false);
              }
            });

            // NetInfo: keep isOnline in store
            netInfoUnsubscribe = NetInfo.addEventListener((state) => {
              set({ isOnline: !!state.isConnected });
              if (state.isConnected) {
                // came online → try to refresh
                checkSessionAndUpdate();
              }
            });

            // Periodic refresh (if authenticated)
            refreshInterval = setInterval(() => {
              if (get().isAuthenticated) {
                checkSessionAndUpdate();
              }
            }, 5 * 60 * 1000);

            console.log('✅ Auth store initialized');
          } catch (error) {
            console.error('❌ Auth store initialization failed:', error);
            set({ isAuthenticated: false, user: null, isInitialized: true, loading: false });
          }
        },

        // ---------- Enhanced Logout ----------
        logout: enhancedLogout,

        // Expose restoreSession explicitly (MMKV → AsyncStorage)
        restoreSession: async () => {
          const restored = await dualStorage.get(AUTH_KEY);
          if (restored?.isAuthenticated && restored?.user) {
            set({
              isAuthenticated: true,
              user: restored.user,
              isProfileComplete: !!restored.isProfileComplete,
              isCollegeSelected: !!restored.isCollegeSelected,
            });
            return true;
          }
          return false;
        },

        // ---------- Profile + flags ----------
        updateProfileComplete: async (isComplete) => {
          await setLogged({ ...get(), isProfileComplete: isComplete });
        },
        updateCollegeSelected: async (isSelected) => {
          await setLogged({ ...get(), isCollegeSelected: isSelected });
        },
        updateUserDetails: async (userData) => {
          await setLogged({ ...get(), user: { ...get().user, ...userData } });
        },

        // ---------- Users Cache (dual storage; Supabase last) ----------
        getAllUsers: async () => {
          try {
            // 1) In-memory
            const mem = get().cachedUsers;
            if (mem?.length) {
              console.log(`✅ Using in-memory users (${mem.length})`);
              return mem;
            }

            // 2) MMKV / Async fallback
            const cachedPayload = await readUsersCache();
            if (cachedPayload?.users?.length) {
              const age = Date.now() - (cachedPayload.timestamp || 0);
              if (age < USERS_CACHE_TTL_MS) {
                console.log(`✅ Using stored users (${cachedPayload.users.length}), cache age ${Math.round(age / 60000)}m`);
                set({ cachedUsers: cachedPayload.users });
                return cachedPayload.users;
              } else {
                console.log('ℹ️ Stored users cache expired, will try refresh if online');
              }
            }

            // 3) Supabase as last option (only if online)
            if (!get().isOnline) {
              console.log('⚠️ Offline; returning stale cache (if any)');
              const users = cachedPayload?.users || [];
              set({ cachedUsers: users });
              return users;
            }

            console.log('🌐 Fetching users from Supabase...');
            const { data: usersData, error } = await supabase
              .from('users')
              .select('*');
            if (error) throw error;

            const transformed = (usersData || []).map(u => ({
              id: u.id,
              userId: u.id,
              full_name: u.full_name,
              fullName: u.full_name,
              username: u.username,
              profile_image: u.profile_image,
              profileImage: u.profile_image,
              profile_initials: u.profile_initials,
              branch: u.branch,
              passout_year: u.passout_year,
              passoutYear: u.passout_year,
              interests: u.interests,
              college: u.college,
              groups:u.groups,
              about: u.bio,
              bio: u.bio,
              created_at: u.created_at,
              updated_at: u.updated_at,
              expo_push_token: u.expo_push_token,
              is_online: u.is_online,
              last_seen: u.last_seen,
            }));

            set({ cachedUsers: transformed });
            await writeUsersCache({ users: transformed, timestamp: Date.now() });

            console.log(`✅ Users fetched & cached (${transformed.length})`);
            return transformed;
          } catch (e) {
            console.error('❌ getAllUsers error:', e?.message || e);
            // return whatever we can find
            const cachedPayload = await readUsersCache();
          const fallback = cachedPayload?.users || [];
            set({ cachedUsers: fallback });
            return fallback;
          }
        },

        clearUsersCache: async () => {
          await clearUsersCache();
          set({ cachedUsers: [] });
          console.log('🧹 Users cache cleared');
        },

        // ---------- Cleanup ----------
        cleanup: () => {
          console.log('🧹 Cleaning up listeners...');
          if (refreshInterval) clearInterval(refreshInterval);
          if (authStateListener) authStateListener.unsubscribe();
          if (appStateListener) appStateListener.remove();
          if (netInfoUnsubscribe) netInfoUnsubscribe();
          if (refreshTimeoutId) clearTimeout(refreshTimeoutId);
        },
      };
    },
    {
      name: AUTH_KEY,
      storage: createJSONStorage(() => mmkvAdapter),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isProfileComplete: state.isProfileComplete,
        isCollegeSelected: state.isCollegeSelected,
        cachedUsers: undefined,
        loading: undefined,
        isInitialized: undefined,
        isOnline: undefined,
      }),
    }
  )
);