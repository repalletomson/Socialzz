// import { create } from 'zustand';
// import { supabase } from '../config/supabaseConfig';
// import { 
//   getGroupMessages, 
//   getGroupMembers,
//   checkGroupMembership,
//   joinGroup as firebaseJoinGroup,
//   leaveGroup as firebaseLeaveGroup
// } from '../lib/firebase';

// const DEFAULT_GROUPS = [
//   { id: 'projects', name: 'Higher studies', image: require('../assets/images/placements.jpeg') },
//   { id: 'movies', name: 'Movies', image: require('../assets/images/CINEMA.jpeg') },
//   { id: 'Fest&Events', name: 'Fest&Events', image: require('../assets/images/Events.jpeg') },
//   { id: 'placements', name: 'Placements', image: require('../assets/images/Placementss.jpeg') },
//   { id: 'gaming', name: 'Gaming', image: require('../assets/images/Gaming.jpeg') },
//   { id: 'coding', name: 'Coding', image: require('../assets/images/alogrithm.jpeg') },
// ];

// export const useGroupStore = create((set, get) => ({
//   // State
//   groups: {},
//   messages: {},
//   cachedMessages: {},
//   loading: false,
//   error: null,
//   messageListeners: {},

//   initializeGroups: async (userGroups) => {
//     set({ loading: true, error: null });
    
//     try {
//       // Initialize all default groups with metadata
//       const groupsData = {};
      
//       for (const defaultGroup of DEFAULT_GROUPS) {
//         groupsData[defaultGroup.id] = {
//           id: defaultGroup.id,
//           name: defaultGroup.name,
//           image: defaultGroup.image,
//           unreadCount: 0,
//           memberCount: 0,
//           lastMessage: '',
//           lastMessageTime: new Date(),
//         };
//       }
      
//       set({ groups: groupsData });
      
//       // Fetch metadata for user's groups
//       await get().fetchGroupMetadata(userGroups);
      
//       // Prefetch last 20 messages for each user group
//       const prefetchPromises = userGroups.map(groupId => 
//         get().prefetchMessages(groupId)
//       );
      
//       await Promise.allSettled(prefetchPromises);
      
//     } catch (error) {
//       console.error('Error initializing groups:', error);
//       set({ error: 'Failed to initialize groups' });
//     } finally {
//       set({ loading: false });
//     }
//   },

//   fetchGroupMetadata: async (groupIds) => {
//     try {
//       const updates = {};
      
//       // Fetch member counts and other metadata
//       const metadataPromises = groupIds.map(async (groupId) => {
//         try {
//           const members = await getGroupMembers(groupId);
//           updates[groupId] = {
//             memberCount: members.length,
//             members: members.map(m => m.id),
//           };
//         } catch (error) {
//           console.warn(`Failed to fetch metadata for group ${groupId}:`, error);
//           updates[groupId] = { memberCount: 0, members: [] };
//         }
//       });
      
//       await Promise.allSettled(metadataPromises);
      
//       // Update groups with fetched metadata
//       set(state => ({
//         groups: {
//           ...state.groups,
//           ...Object.keys(updates).reduce((acc, groupId) => {
//             acc[groupId] = { ...state.groups[groupId], ...updates[groupId] };
//             return acc;
//           }, {})
//         }
//       }));
      
//     } catch (error) {
//       console.error('Error fetching group metadata:', error);
//     }
//   },

//   prefetchMessages: async (groupId) => {
//     try {
//       // Get last 20 messages for instant display
//       const unsubscribe = getGroupMessages(
//         groupId,
//         (messages) => {
//           const recentMessages = messages.slice(-20);
          
//           set(state => ({
//             cachedMessages: {
//               ...state.cachedMessages,
//               [groupId]: recentMessages
//             }
//           }));
          
//           // Update group metadata with last message info
//           if (messages.length > 0) {
//             const lastMessage = messages[messages.length - 1];
//             get().updateGroupMetadata(groupId, {
//               lastMessage: lastMessage.text,
//               lastMessageTime: new Date(lastMessage.timestamp),
//             });
//           }
          
//           // Unsubscribe after getting initial data
//           unsubscribe();
//         },
//         (error) => {
//           console.error(`Error prefetching messages for ${groupId}:`, error);
//         }
//       );
      
//     } catch (error) {
//       console.error(`Error setting up prefetch for ${groupId}:`, error);
//     }
//   },

//   subscribeToMessages: (groupId) => {
//     // Clean up existing listener
//     get().unsubscribeFromMessages(groupId);
    
//     const unsubscribe = getGroupMessages(
//       groupId,
//       (messages) => {
//         set(state => ({
//           messages: {
//             ...state.messages,
//             [groupId]: messages
//           },
//           cachedMessages: {
//             ...state.cachedMessages,
//             [groupId]: messages.slice(-20) // Keep last 20 cached
//           }
//         }));
        
//         // Update group metadata
//         if (messages.length > 0) {
//           const lastMessage = messages[messages.length - 1];
//           get().updateGroupMetadata(groupId, {
//             lastMessage: lastMessage.text,
//             lastMessageTime: new Date(lastMessage.timestamp),
//           });
//         }
//       },
//       (error) => {
//         console.error(`Error in message subscription for ${groupId}:`, error);
//         set({ error: `Failed to load messages for ${groupId}` });
//       }
//     );
    
//     // Store the unsubscribe function
//     set(state => ({
//       messageListeners: {
//         ...state.messageListeners,
//         [groupId]: unsubscribe
//       }
//     }));
    
//     return unsubscribe;
//   },

//   unsubscribeFromMessages: (groupId) => {
//     const { messageListeners } = get();
//     const unsubscribe = messageListeners[groupId];
    
//     if (unsubscribe) {
//       unsubscribe();
//       set(state => {
//         const newListeners = { ...state.messageListeners };
//         delete newListeners[groupId];
//         return { messageListeners: newListeners };
//       });
//     }
//   },

//   updateGroupMetadata: (groupId, updates) => {
//     set(state => ({
//       groups: {
//         ...state.groups,
//         [groupId]: {
//           ...state.groups[groupId],
//           ...updates
//         }
//       }
//     }));
//   },

//   addMessage: (groupId, message) => {
//     set(state => {
//       const currentMessages = state.messages[groupId] || [];
//       const updatedMessages = [...currentMessages, message];
      
//       return {
//         messages: {
//           ...state.messages,
//           [groupId]: updatedMessages
//         },
//         cachedMessages: {
//           ...state.cachedMessages,
//           [groupId]: updatedMessages.slice(-20)
//         }
//       };
//     });
    
//     // Update group metadata
//     get().updateGroupMetadata(groupId, {
//       lastMessage: message.text,
//       lastMessageTime: new Date(message.timestamp),
//     });
//   },

//   updateUnreadCount: (groupId, count) => {
//     get().updateGroupMetadata(groupId, { unreadCount: count });
//   },

//   clearCache: () => {
//     // Unsubscribe from all listeners
//     const { messageListeners } = get();
//     Object.values(messageListeners).forEach(unsubscribe => unsubscribe());
    
//     set({
//       groups: {},
//       messages: {},
//       cachedMessages: {},
//       messageListeners: {},
//       error: null
//     });
//   },

//   joinGroup: async (userId, groupId) => {
//     try {
//       // Update Supabase first
//       const { data: userData, error: fetchError } = await supabase
//         .from('users')
//         .select('groups')
//         .eq('id', userId)
//         .single();
      
//       if (fetchError) throw fetchError;
      
//       const currentGroups = userData?.groups || [];
//       if (currentGroups.includes(groupId)) {
//         return; // Already a member
//       }
      
//       const updatedGroups = [...currentGroups, groupId];
      
//       const { error: updateError } = await supabase
//         .from('users')
//         .update({ groups: updatedGroups })
//         .eq('id', userId);
      
//       if (updateError) throw updateError;
      
//       // Update Firebase (best effort)
//       try {
//         await firebaseJoinGroup(userId, groupId);
//       } catch (firebaseError) {
//         console.warn('Firebase join group failed:', firebaseError);
//       }
      
//       // Update local state
//       await get().fetchGroupMetadata([groupId]);
//       await get().prefetchMessages(groupId);
      
//     } catch (error) {
//       console.error('Error joining group:', error);
//       throw error;
//     }
//   },

//   leaveGroup: async (userId, groupId) => {
//     try {
//       // Update Supabase first
//       const { data: userData, error: fetchError } = await supabase
//         .from('users')
//         .select('groups')
//         .eq('id', userId)
//         .single();
      
//       if (fetchError) throw fetchError;
      
//       const currentGroups = userData?.groups || [];
//       const updatedGroups = currentGroups.filter(id => id !== groupId);
      
//       const { error: updateError } = await supabase
//         .from('users')
//         .update({ groups: updatedGroups })
//         .eq('id', userId);
      
//       if (updateError) throw updateError;
      
//       // Update Firebase (best effort)
//       try {
//         await firebaseLeaveGroup(userId, groupId);
//       } catch (firebaseError) {
//         console.warn('Firebase leave group failed:', firebaseError);
//       }
      
//       // Clean up local state
//       get().unsubscribeFromMessages(groupId);
      
//       set(state => {
//         const newMessages = { ...state.messages };
//         const newCachedMessages = { ...state.cachedMessages };
//         delete newMessages[groupId];
//         delete newCachedMessages[groupId];
        
//         return {
//           messages: newMessages,
//           cachedMessages: newCachedMessages
//         };
//       });
      
//     } catch (error) {
//       console.error('Error leaving group:', error);
//       throw error;
//     }
//   },
// }));

import { create } from 'zustand';
import { supabase } from '../config/supabaseConfig';
import { 
  getGroupMessages, 
  getGroupMembers,
  checkGroupMembership,
  joinGroup as firebaseJoinGroup,
  leaveGroup as firebaseLeaveGroup
} from '../lib/firebase';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { MMKV } from 'react-native-mmkv';
import AsyncStorage from '@react-native-async-storage/async-storage';

const storage = new MMKV();
const GROUPS_KEY = 'cached_groups';
const MESSAGES_KEY = 'cached_messages';

const DEFAULT_GROUPS = [
  { id: 'projects', name: 'Higher studies', image: require('../assets/images/placements.jpeg') },
  { id: 'movies', name: 'Movies', image: require('../assets/images/CINEMA.jpeg') },
  { id: 'Fest&Events', name: 'Fest&Events', image: require('../assets/images/Events.jpeg') },
  { id: 'placements', name: 'Placements', image: require('../assets/images/Placementss.jpeg') },
  { id: 'gaming', name: 'Gaming', image: require('../assets/images/Gaming.jpeg') },
  { id: 'coding', name: 'Coding', image: require('../assets/images/alogrithm.jpeg') },
];

export const useGroupStore = create((set, get) => ({
  groups: {},
  messages: {},
  cachedMessages: {},
  messageListeners: {},
  loading: false,
  error: null,
  online: true,
  appState: 'active',

  initializeGroups: async (userGroups) => {
    set({ loading: true, error: null });

    // Load from MMKV first
    try {
      const cachedGroups = storage.getString(GROUPS_KEY);
      const cachedMessages = storage.getString(MESSAGES_KEY);
      if (cachedGroups && cachedMessages) {
        set({
          groups: JSON.parse(cachedGroups),
          cachedMessages: JSON.parse(cachedMessages)
        });
      } else {
        // Fallback to AsyncStorage
        const asyncGroups = await AsyncStorage.getItem(GROUPS_KEY);
        const asyncMessages = await AsyncStorage.getItem(MESSAGES_KEY);
        if (asyncGroups && asyncMessages) {
          set({
            groups: JSON.parse(asyncGroups),
            cachedMessages: JSON.parse(asyncMessages)
          });
        } else {
          // Fallback to Supabase (last resort)
          await get().fetchFromSupabase(userGroups);
        }
      }
    } catch (err) {
      console.error('Cache load error:', err);
    }

    // Setup NetInfo + AppState listeners
    get().setupNetworkListeners();
    set({ loading: false });
  },

  fetchFromSupabase: async (userGroups) => {
    const groupsData = {};
    for (const group of DEFAULT_GROUPS) {
      groupsData[group.id] = {
        id: group.id,
        name: group.name,
        image: group.image,
        unreadCount: 0,
        memberCount: 0,
        lastMessage: '',
        lastMessageTime: new Date()
      };
    }
    set({ groups: groupsData });

    // Fetch metadata
    await get().fetchGroupMetadata(userGroups);
    // Prefetch last 20 messages
    const promises = userGroups.map(gid => get().prefetchMessages(gid));
    await Promise.allSettled(promises);
    // Save to cache
    storage.set(GROUPS_KEY, JSON.stringify(get().groups));
    storage.set(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
    await AsyncStorage.setItem(GROUPS_KEY, JSON.stringify(get().groups));
    await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
  },

  setupNetworkListeners: () => {
    // NetInfo listener
    NetInfo.addEventListener(state => {
      set({ online: state.isConnected });
      if (state.isConnected) {
        get().syncOnline();
      }
    });
    // AppState listener
    AppState.addEventListener('change', nextState => {
      const { appState } = get();
      if (appState.match(/inactive|background/) && nextState === 'active') {
        if (get().online) {
          get().syncOnline();
        }
      }
      set({ appState: nextState });
    });
  },

  syncOnline: async () => {
    const userGroups = Object.keys(get().groups);
    await get().fetchGroupMetadata(userGroups);
    const promises = userGroups.map(gid => get().prefetchMessages(gid));
    await Promise.allSettled(promises);
  },

  fetchGroupMetadata: async (groupIds) => {
    const updates = {};
    const promises = groupIds.map(async gid => {
      try {
        const members = await getGroupMembers(gid);
        updates[gid] = {
          memberCount: members.length,
          members: members.map(m => m.id)
        };
      } catch (err) {
        console.warn('Metadata fetch error', gid, err);
        updates[gid] = { memberCount: 0, members: [] };
      }
    });
    await Promise.allSettled(promises);
    set(state => ({
      groups: {
        ...state.groups,
        ...Object.fromEntries(Object.entries(updates).map(([gid, data]) => [gid, {
          ...state.groups[gid],
          ...data
        }]))
      }
    }));
  },

 prefetchMessages: async (groupId) => {
  const unsubscribe = getGroupMessages(
    groupId,
    (messages) => {
      set(state => {
        // Merge with existing to avoid overwriting
        const existingCached = state.cachedMessages[groupId] || [];
        const merged = [...existingCached];
        
        messages.forEach(msg => {
          if (!merged.some(m => m.id === msg.id)) {
            merged.push(msg);
          }
        });
        
        const last20 = merged.slice(-20);
        
        return {
          cachedMessages: {
            ...state.cachedMessages,
            [groupId]: last20
          }
        };
      });
      
      if (messages.length) {
        const last = messages[messages.length - 1];
        get().updateGroupMetadata(groupId, {
          lastMessage: last.text,
          lastMessageTime: new Date(last.timestamp)
        });
      }
      
      storage.set(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
      AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
      unsubscribe(); // prefetch only
    },
    (err) => {
      console.error('Prefetch error', groupId, err);
    }
  );
},

  // subscribeToMessages: (groupId) => {
  //   get().unsubscribeFromMessages(groupId);
  //   const unsubscribe = getGroupMessages(
  //     groupId,
  //     (messages) => {
  //       set(state => ({
  //         messages: {
  //           ...state.messages,
  //           [groupId]: messages
  //         },
  //         cachedMessages: {
  //           ...state.cachedMessages,
  //           [groupId]: messages.slice(-20)
  //         }
  //       }));
  //       if (messages.length) {
  //         const last = messages[messages.length - 1];
  //         get().updateGroupMetadata(groupId, {
  //           lastMessage: last.text,
  //           lastMessageTime: new Date(last.timestamp)
  //         });
  //       }
  //       storage.set(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
  //       AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
  //     },
  //     (err) => {
  //       console.error('Live sub error', groupId, err);
  //       set({ error: `Failed to load ${groupId}` });
  //     }
  //   );
  //   set(state => ({
  //     messageListeners: {
  //       ...state.messageListeners,
  //       [groupId]: unsubscribe
  //     }
  //   }));
  //   return unsubscribe;
  // },
subscribeToMessages: (groupId) => {
  get().unsubscribeFromMessages(groupId);
  const unsubscribe = getGroupMessages(
    groupId,
    (messages) => {
      set(state => {
        // Merge with existing cached messages to avoid overwriting
        const existingCached = state.cachedMessages[groupId] || [];
        const newCachedMessages = [...existingCached];
        
        // Add new messages that aren't already in cache
        messages.forEach(newMsg => {
          if (!newCachedMessages.some(msg => msg.id === newMsg.id)) {
            newCachedMessages.push(newMsg);
          }
        });
        
        // Keep only the last 20 messages
        const finalCached = newCachedMessages.slice(-20);
        
        return {
          messages: {
            ...state.messages,
            [groupId]: messages
          },
          cachedMessages: {
            ...state.cachedMessages,
            [groupId]: finalCached
          }
        };
      });
      
      if (messages.length) {
        const last = messages[messages.length - 1];
        get().updateGroupMetadata(groupId, {
          lastMessage: last.text,
          lastMessageTime: new Date(last.timestamp)
        });
      }
      
      storage.set(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
      AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(get().cachedMessages));
    },
    (err) => {
      console.error('Live sub error', groupId, err);
      set({ error: `Failed to load ${groupId}` });
    }
  );
  
  set(state => ({
    messageListeners: {
      ...state.messageListeners,
      [groupId]: unsubscribe
    }
  }));
  return unsubscribe;
},
  unsubscribeFromMessages: (groupId) => {
    const { messageListeners } = get();
    if (messageListeners[groupId]) {
      messageListeners[groupId]();
      const updated = { ...messageListeners };
      delete updated[groupId];
      set({ messageListeners: updated });
    }
  },

  updateGroupMetadata: (groupId, updates) => {
    set(state => ({
      groups: {
        ...state.groups,
        [groupId]: {
          ...state.groups[groupId],
          ...updates
        }
      }
    }));
    storage.set(GROUPS_KEY, JSON.stringify(get().groups));
    AsyncStorage.setItem(GROUPS_KEY, JSON.stringify(get().groups));
  },

  // addMessage: (groupId, message) => {
  //   set(state => {
  //     const msgs = state.messages[groupId] || [];
  //     const updated = [...msgs, message];
  //     return {
  //       messages: {
  //         ...state.messages,
  //         [groupId]: updated
  //       },
  //       cachedMessages: {
  //         ...state.cachedMessages,
  //         [groupId]: updated.slice(-20)
  //       }
  //     };
  //   });
  //   get().updateGroupMetadata(groupId, {
  //     lastMessage: message.text,
  //     lastMessageTime: new Date(message.timestamp)
  //   });
  // },
addMessage: (groupId, message) => {
  set(state => {
    const currentMsgs = state.messages[groupId] || [];
    const currentCached = state.cachedMessages[groupId] || [];
    
    // Check if message already exists to avoid duplicates
    const messageExists = currentMsgs.some(msg => msg.id === message.id);
    const cachedExists = currentCached.some(msg => msg.id === message.id);
    
    if (messageExists && cachedExists) {
      return state; // Don't add duplicates
    }
    
    const updatedMessages = messageExists ? currentMsgs : [...currentMsgs, message];
    const updatedCached = cachedExists ? currentCached : [...currentCached, message].slice(-20);
    
    return {
      messages: {
        ...state.messages,
        [groupId]: updatedMessages
      },
      cachedMessages: {
        ...state.cachedMessages,
        [groupId]: updatedCached
      }
    };
  });
  
  if (message.text) {
    get().updateGroupMetadata(groupId, {
      lastMessage: message.text,
      lastMessageTime: new Date(message.timestamp)
    });
  }
},

// Add this function to remove optimistic messages on error
removeMessage: (groupId, messageId) => {
  set(state => {
    const filteredMessages = (state.messages[groupId] || []).filter(msg => msg.id !== messageId);
    const filteredCached = (state.cachedMessages[groupId] || []).filter(msg => msg.id !== messageId);
    
    return {
      messages: {
        ...state.messages,
        [groupId]: filteredMessages
      },
      cachedMessages: {
        ...state.cachedMessages,
        [groupId]: filteredCached
      }
    };
  });
},
  paginateMessages: async (groupId, beforeTimestamp) => {
    // TODO: implement Firebase paginated fetch
    // Pass `beforeTimestamp` to your getGroupMessages or similar
  },

  clearCache: () => {
    const { messageListeners } = get();
    Object.values(messageListeners).forEach(unsub => unsub());
    set({
      groups: {},
      messages: {},
      cachedMessages: {},
      messageListeners: {},
      error: null
    });
    storage.delete(GROUPS_KEY);
    storage.delete(MESSAGES_KEY);
    AsyncStorage.removeItem(GROUPS_KEY);
    AsyncStorage.removeItem(MESSAGES_KEY);
  },

  joinGroup: async (userId, groupId) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('groups')
        .eq('id', userId)
        .single();
      if (error) throw error;
      const current = data?.groups || [];
      if (current.includes(groupId)) return;
      const updated = [...current, groupId];
      const { error: updErr } = await supabase
        .from('users')
        .update({ groups: updated })
        .eq('id', userId);
      if (updErr) throw updErr;
      try { await firebaseJoinGroup(userId, groupId); } catch {}
      await get().fetchGroupMetadata([groupId]);
      await get().prefetchMessages(groupId);
    } catch (err) {
      console.error('Join group error', err);
    }
  },

  leaveGroup: async (userId, groupId) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('groups')
        .eq('id', userId)
        .single();
      if (error) throw error;
      const current = data?.groups || [];
      const updated = current.filter(g => g !== groupId);
      const { error: updErr } = await supabase
        .from('users')
        .update({ groups: updated })
        .eq('id', userId);
      if (updErr) throw updErr;
      try { await firebaseLeaveGroup(userId, groupId); } catch {}
      get().unsubscribeFromMessages(groupId);
      set(state => {
        const msgs = { ...state.messages };
        const cache = { ...state.cachedMessages };
        delete msgs[groupId];
        delete cache[groupId];
        return { messages: msgs, cachedMessages: cache };
      });
    } catch (err) {
      console.error('Leave group error', err);
    }
  },
}));
