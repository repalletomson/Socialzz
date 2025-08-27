// stores/useChatStore.js
import { create } from 'zustand';
import { 
  collection, query, where, orderBy, onSnapshot, 
  getDoc, doc, setDoc, updateDoc, arrayUnion 
} from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { supabase } from '../config/supabaseConfig';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import NetInfo from '@react-native-community/netinfo';

// -------------------- Constants --------------------
const CHAT_STORE_KEY = 'chat_store_state';
const DEFAULT_PROFILE = 'https://assets.grok.com/users/8c354dfe-946c-4a32-b2de-5cb3a8ab9776/generated/h4epnwdFODX6hW0L/image.jpg';
const MAX_RETRY_ATTEMPTS = 3;

// -------------------- MMKV Storage --------------------
const mmkv = new MMKV({ id: 'chat-store' });

const storage = {
  getItem: (name) => {
    try {
      const value = mmkv.getString(name);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      mmkv.set(name, JSON.stringify(value));
    } catch (error) {
      console.warn('MMKV set error:', error);
    }
  },
  removeItem: (name) => {
    try {
      mmkv.delete(name);
    } catch (error) {
      console.warn('MMKV delete error:', error);
    }
  },
};

// -------------------- Store --------------------
export const useChatStore = create(
  persist(
    (set, get) => {
      let chatsUnsubscribe = null;
      let netInfoUnsubscribe = null;
      let retryCount = 0;
      let retryTimeout = null;
      let currentUserId = null;

      // Helper function to update cache in real-time
      const updateCache = (newChats) => {
        const currentState = get();
        storage.setItem(CHAT_STORE_KEY, JSON.stringify({
          ...currentState,
          chats: newChats,
          lastUpdated: Date.now(),
        }));
      };

      // Helper to sort chats by last message time
      const sortChatsByLastMessage = (chats) => {
        return chats.sort((a, b) => {
          const timeA = a.lastMessageTime?.toDate?.() || a.lastMessageTime || new Date(0);
          const timeB = b.lastMessageTime?.toDate?.() || b.lastMessageTime || new Date(0);
          return new Date(timeB) - new Date(timeA);
        });
      };

      // Filter out deleted chats
      const filterChats = (chats) => {
        const { deletedChats } = get();
        return chats.filter(chat => !deletedChats.includes(chat.id));
      };

      return {
        // State
        chats: [],
        loading: true,
        error: null,
        deletedChats: [],
        clearedChats: [],
        initialized: false,
        lastUpdated: null,
        isOnline: true,
        retryAttempt: 0,

        // ---------- Lifecycle ----------
        initialize: async () => {
          // Set up network connectivity listener
          netInfoUnsubscribe = NetInfo.addEventListener((state) => {
            const isOnline = !!state.isConnected;
            set({ isOnline });
            
            if (isOnline && get().error) {
              get().retryFailedOperations();
            }
          });

          const netState = await NetInfo.fetch();
          set({ isOnline: !!netState.isConnected });
        },

        // ---------- Core Methods ----------
        initializeMetadata: async (uid) => {
          if (get().initialized) return;
          
          try {
            if (!get().isOnline) {
              set({ initialized: true });
              return;
            }

            const ref = doc(db, 'users', uid, 'chatMetadata', 'meta');
            const snap = await getDoc(ref);
            
            if (snap.exists()) {
              const data = snap.data();
              set({
                deletedChats: data.deletedChats || [],
                clearedChats: data.clearedChats || [],
                initialized: true,
              });
            } else {
              const defaultMetadata = { deletedChats: [], clearedChats: [] };
              await setDoc(ref, defaultMetadata);
              set({ ...defaultMetadata, initialized: true });
            }
          } catch (error) {
            set({ initialized: true });
          }
        },

        fetchChats: async (uid, forceRefresh = false) => {
          if (!uid) {
            set({ chats: [], loading: false });
            return;
          }

          currentUserId = uid; // Store for real-time updates

          const cachedChats = get().chats;
          
          // Use cache if not forcing refresh
          // if (!forceRefresh && cachedChats.length > 0) {
          //   set({ loading: false, error: null });
          //   return;
          // }

          if (!get().isOnline) {
            if (cachedChats.length > 0) {
              set({ loading: false, error: 'Offline - showing cached chats' });
            } else {
              set({ loading: false, error: 'No internet connection' });
            }
            return;
          }

          set({ loading: true, error: null, retryAttempt: 0 });

          if (chatsUnsubscribe) {
            chatsUnsubscribe();
          }

          try {
            const q = query(
              collection(db, 'chats'),
              where('participants', 'array-contains', uid),
              orderBy('lastMessageTime', 'desc')
            );

            // REAL-TIME LISTENER - This is key for live updates
            chatsUnsubscribe = onSnapshot(q, 
              async (snapshot) => {
                try {
                    console.log('skfjdk')
                  retryCount = 0;
                  
                  const chatPromises = snapshot.docs.map(async (docSnapshot) => {
                    const data = docSnapshot.data();
                    const otherUserId = data.participants.find(id => id !== uid);
                    
                    if (!otherUserId) return null;

                    try {
                      const { data: userData, error } = await supabase
                        .from('users')
                        .select('full_name, username, profile_image, college, branch, bio, is_online, last_seen')
                        .eq('id', otherUserId)
                        .single();

                      if (error || !userData) {
                        return {
                          id: docSnapshot.id,
                          ...data,
                          recipient: {
                            id: otherUserId,
                            fullName: 'Unknown User',
                            profileImage: DEFAULT_PROFILE,
                          },
                          recipientId: otherUserId,
                        };
                      }

                      return {
                        id: docSnapshot.id,
                        ...data,
                        recipient: {
                          id: otherUserId,
                          fullName: userData.full_name,
                          username: userData.username,
                          profileImage: userData.profile_image || DEFAULT_PROFILE,
                          college: userData.college,
                          branch: userData.branch,
                          online: userData.is_online,
                          lastSeen: userData.last_seen,
                        },
                        recipientId: otherUserId,
                      };
                    } catch (error) {
                      return {
                        id: docSnapshot.id,
                        ...data,
                        recipient: {
                          id: otherUserId,
                          fullName: 'Unknown User',
                          profileImage: DEFAULT_PROFILE,
                        },
                        recipientId: otherUserId,
                      };
                    }
                  });

                  const chatData = await Promise.all(chatPromises);
                  const filteredChats = filterChats(chatData.filter(Boolean));
                  const sortedChats = sortChatsByLastMessage(filteredChats);
                  
                  // Update both state and cache in real-time
                  set({ 
                    chats: sortedChats, 
                    loading: false, 
                    lastUpdated: Date.now(),
                    error: null,
                    retryAttempt: 0
                  });

                  // Update cache immediately with sorted chats
                  updateCache(sortedChats);

                } catch (innerError) {
                  get().handleFetchError(uid, innerError);
                }
              },
              (error) => {
                get().handleFetchError(uid, error);
              }
            );

          } catch (err) {
            get().handleFetchError(uid, err);
          }
        },

        // ---------- Real-time Message Update ----------
        updateChatLastMessage: (chatId, lastMessage, lastMessageTime, lastSender) => {
          set((state) => {
            const updatedChats = state.chats.map(chat => {
              if (chat.id === chatId) {
                return {
                  ...chat,
                  lastMessage,
                  lastMessageTime: lastMessageTime || new Date(),
                  lastSender,
                };
              }
              return chat;
            });

            const sortedChats = sortChatsByLastMessage(updatedChats);
            
            // Update cache in real-time
            updateCache(sortedChats);

            return { chats: sortedChats };
          });
        },

        // ---------- Mark Chat as Read ----------
        markChatAsRead: (chatId) => {
          set((state) => {
            const updatedChats = state.chats.map(chat => {
              if (chat.id === chatId) {
                return { ...chat, unreadCount: 0 };
              }
              return chat;
            });

            updateCache(updatedChats);
            return { chats: updatedChats };
          });
        },

        // ---------- Add New Chat ----------
        addNewChat: (newChatData) => {
          set((state) => {
            // Check if chat already exists
            const existingChatIndex = state.chats.findIndex(chat => chat.id === newChatData.id);
            
            let updatedChats;
            if (existingChatIndex !== -1) {
              // Update existing chat
              updatedChats = state.chats.map((chat, index) => 
                index === existingChatIndex ? { ...chat, ...newChatData } : chat
              );
            } else {
              // Add new chat
              updatedChats = [newChatData, ...state.chats];
            }

            const sortedChats = sortChatsByLastMessage(updatedChats);
            updateCache(sortedChats);

            return { chats: sortedChats };
          });
        },

        // ---------- Error Handling ----------
        handleFetchError: (uid, error) => {
          const { retryAttempt, chats: cachedChats } = get();
          
          if (retryAttempt < MAX_RETRY_ATTEMPTS) {
            const delay = Math.pow(2, retryAttempt) * 1000;
            set({ retryAttempt: retryAttempt + 1 });
            
            retryTimeout = setTimeout(() => {
              get().fetchChats(uid);
            }, delay);
            
            set({ 
              error: `Connection issue. Retrying... (${retryAttempt + 1}/${MAX_RETRY_ATTEMPTS})`,
              loading: false
            });
          } else {
            if (cachedChats.length > 0) {
              set({ loading: false, error: 'Network unavailable. Showing cached chats.' });
            } else {
              set({ loading: false, error: 'Failed to load chats.' });
            }
          }
        },

        retryFailedOperations: () => {
          const { error } = get();
          if (error && currentUserId) {
            get().fetchChats(currentUserId, true);
          }
        },

        // ---------- Optimized Chat Operations ----------
        deleteChat: async (uid, chatRoomId) => {
          set((state) => {
            const updatedDeletedChats = [...state.deletedChats, chatRoomId];
            const updatedChats = state.chats.filter(chat => chat.id !== chatRoomId);
            
            updateCache(updatedChats);
            
            return {
              deletedChats: updatedDeletedChats,
              chats: updatedChats
            };
          });

          if (get().isOnline) {
            try {
              const ref = doc(db, 'users', uid, 'chatMetadata', 'meta');
              await updateDoc(ref, { deletedChats: arrayUnion(chatRoomId) });
            } catch (error) {
              console.error('Error syncing delete:', error);
            }
          }
        },

        // ---------- Cleanup ----------
        cleanup: () => {
          if (chatsUnsubscribe) {
            chatsUnsubscribe();
            chatsUnsubscribe = null;
          }
          if (netInfoUnsubscribe) {
            netInfoUnsubscribe();
          }
          if (retryTimeout) {
            clearTimeout(retryTimeout);
          }
          currentUserId = null;
        },

        // ---------- Manual Refresh ----------
        refreshChats: (uid) => {
          get().fetchChats(uid, true);
        },

        clearError: () => {
          set({ error: null });
        },

        // Helper function to filter chats
        filterChats,
      };
    },
    {
      name: CHAT_STORE_KEY,
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        deletedChats: state.deletedChats,
        clearedChats: state.clearedChats,
        initialized: state.initialized,
        chats: state.chats,
        lastUpdated: state.lastUpdated,
        loading: undefined,
        error: undefined,
        isOnline: undefined,
        retryAttempt: undefined,
      }),
    }
  )
);