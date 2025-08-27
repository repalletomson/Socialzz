import { Redirect, Stack, Slot, useRouter } from "expo-router";
import { BackHandler, Text, View } from 'react-native';
import { useEffect, useCallback, useRef } from 'react';

import { useAuthStore } from '../../stores/useAuthStore';
import { useGroupStore } from "../../stores/useGroupStore";
import { useChatStore } from "../../stores/useChatStore";
const LoadingView = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
    <Text style={{ color: '#fff' }}>Loading... please wait</Text>
  </View>
);

const Layout = () => {
  const { isAuthenticated, isProfileComplete, user } = useAuthStore();
  const { initializeGroups } = useGroupStore();
  // const { initializeMetadata, fetchChats, cleanup: cleanupChats, initialize: initializeChats } = useChatStore();
  const router = useRouter();


useEffect(() => {
  const { initialize, cleanup } = useChatStore.getState();
  initialize();
  
  return () => cleanup();
}, []);
  // // Auth effect
  useEffect(() => {
    if (typeof isAuthenticated === 'undefined' || isAuthenticated===false) {
      return <LoadingView />;
    }

    const checkAuth = async () => {
      try {
        if (!isAuthenticated) {
          await router.replace('/(auth)/welcome');
        } else if (!isProfileComplete) {
          await router.replace('/(auth)/onboarding');
        }
      } catch (error) {
        console.error('Navigation error:', error);
      }
    };

    checkAuth();
  }, [isAuthenticated, isProfileComplete]);

  if (typeof isAuthenticated === 'undefined') {
    return <LoadingView />;
  }

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="createpost"
        options={{
          presentation: 'modal',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="[chatRoom]"
        options={{
          headerShown: false,
        }} 
      />  
      <Stack.Screen
        name="groupRoom"
        options={{
          headerShown: false,
        }} 
      />  
      <Stack.Screen
        name="editprofile" 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="postDetailView" 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="profile" 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="search" 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="settings" 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="streak" 
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
};

export default Layout;