import { create } from 'zustand';
import { doc, getDoc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

export const useChatMetadataStore = create((set, get) => ({
  deletedChats: [],
  clearedChats: [],
  initialized: false,
  initializeMetadata: async (uid) => {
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
      await setDoc(ref, { deletedChats: [], clearedChats: [] });
      set({ deletedChats: [], clearedChats: [], initialized: true });
    }
  },
  deleteChat: async (uid, chatRoomId) => {
    const ref = doc(db, 'users', uid, 'chatMetadata', 'meta');
    await updateDoc(ref, { deletedChats: arrayUnion(chatRoomId) });
    set((state) => ({
      deletedChats: [...state.deletedChats, chatRoomId],
    }));
  },
  clearChat: async (uid, chatRoomId) => {
    const ref = doc(db, 'users', uid, 'chatMetadata', 'meta');
    await updateDoc(ref, { clearedChats: arrayUnion(chatRoomId) });
    set((state) => ({
      clearedChats: [...state.clearedChats, chatRoomId],
    }));
  },
  filterChats: (chats) => {
    const { deletedChats } = get();
    return chats.filter((chat) => !deletedChats.includes(chat.id));
  },
  filterMessages: (chatRoomId, messages) => {
    const { clearedChats } = get();
    return clearedChats.includes(chatRoomId) ? [] : messages;
  },
}));