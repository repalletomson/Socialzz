import { create } from 'zustand';
import { doc, setDoc, getDoc, updateDoc, increment, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

export const useUnreadStore = create((set, get) => ({
  // State
  unreadCounts: {}, // { chatRoomId: count }
  loading: false,
  error: null,
  listeners: {},

  // Initialize unread counts for user
  initializeUnreadCounts: async (userId) => {
    if (!userId) return;
    
    set({ loading: true, error: null });
    
    try {
      // Set up real-time listener for unread counts
      const unreadRef = doc(db, 'users', userId, 'unreadCounts', 'counts');
      
      const unsubscribe = onSnapshot(unreadRef, (doc) => {
        if (doc.exists()) {
          const data = doc.data();
          set({ unreadCounts: data.counts || {}, loading: false });
        } else {
          // Create initial document
          setDoc(unreadRef, {
            counts: {},
            updatedAt: new Date()
          });
          set({ unreadCounts: {}, loading: false });
        }
      }, (error) => {
        console.error('Error listening to unread counts:', error);
        set({ error: error.message, loading: false });
      });
      
      // Store the unsubscribe function
      set(state => ({
        listeners: { ...state.listeners, [userId]: unsubscribe }
      }));
      
    } catch (error) {
      console.error('Error initializing unread counts:', error);
      set({ error: error.message, loading: false });
    }
  },

  // Increment unread count for a chat
  incrementUnreadCount: async (recipientUserId, chatRoomId) => {
    if (!recipientUserId || !chatRoomId) return;
    
    try {
      const unreadRef = doc(db, 'users', recipientUserId, 'unreadCounts', 'counts');
      
      // Get current counts
      const unreadDoc = await getDoc(unreadRef);
      const currentCounts = unreadDoc.exists() ? unreadDoc.data().counts || {} : {};
      
      // Increment count for this chat
      const newCount = (currentCounts[chatRoomId] || 0) + 1;
      const updatedCounts = { ...currentCounts, [chatRoomId]: newCount };
      
      // Update Firebase
      await setDoc(unreadRef, {
        counts: updatedCounts,
        updatedAt: new Date()
      }, { merge: true });
      
      console.log(`✅ Incremented unread count for chat ${chatRoomId} to ${newCount}`);
    } catch (error) {
      console.error('Error incrementing unread count:', error);
    }
  },

  // Clear unread count for a chat (when user opens the chat)
  clearUnreadCount: async (userId, chatRoomId) => {
    if (!userId || !chatRoomId) return;
    
    try {
      const unreadRef = doc(db, 'users', userId, 'unreadCounts', 'counts');
      
      // Get current counts
      const unreadDoc = await getDoc(unreadRef);
      const currentCounts = unreadDoc.exists() ? unreadDoc.data().counts || {} : {};
      
      // Remove count for this chat
      const updatedCounts = { ...currentCounts };
      delete updatedCounts[chatRoomId];
      
      // Update Firebase
      await setDoc(unreadRef, {
        counts: updatedCounts,
        updatedAt: new Date()
      }, { merge: true });
      
      console.log(`✅ Cleared unread count for chat ${chatRoomId}`);
    } catch (error) {
      console.error('Error clearing unread count:', error);
    }
  },

  // Get unread count for a specific chat
  getUnreadCount: (chatRoomId) => {
    const { unreadCounts } = get();
    return unreadCounts[chatRoomId] || 0;
  },

  // Get total unread count across all chats
  getTotalUnreadCount: () => {
    const { unreadCounts } = get();
    return Object.values(unreadCounts).reduce((total, count) => total + count, 0);
  },

  // Clean up listeners
  cleanup: () => {
    const { listeners } = get();
    Object.values(listeners).forEach(unsubscribe => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
    set({
      unreadCounts: {},
      listeners: {},
      loading: false,
      error: null
    });
  }
}));