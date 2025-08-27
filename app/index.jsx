// // app/index.js
// import React, { useEffect, useState, useCallback, useRef } from 'react';
// import { View, StyleSheet, Text } from 'react-native';
// import { Redirect } from 'expo-router';
// import { useAuthStore } from '../stores/useAuthStore';
// import { useGroupStore } from '../stores/useGroupStore';
// import { useChatStore } from '../stores/useChatStore';
// import { AppText } from './_layout';

// const Loader = () => (
//   <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
//     <AppText style={{ color: '#fff', fontSize: 32, fontFamily: 'GeneralSans-Bold' }}>Socialz.</AppText>
//   </View>
// );

// export default function IndexPage() {
//   const { isAuthenticated, isProfileComplete, isCollegeSelected, isInitialized, initialize, user } = useAuthStore();
//   const { initializeGroups, loading: groupLoading, error: groupError } = useGroupStore();
//   const { 
//     initializeMetadata, 
//     fetchChats,
//     initialized: chatInitialized,
//     loading: chatLoading,
//     cleanup: cleanupChats 
//   } = useChatStore();
//   const [redirectTo, setRedirectTo] = useState(null);
//   const [isReady, setIsReady] = useState(false);
//   const isInitializingGroups = useRef(false);
//   const isInitializingChat = useRef(false);

//   // Debounced initialization for groups to prevent rapid calls
//   const debouncedInitializeGroups = useCallback(() => {
//     if (isInitializingGroups.current || !user?.groups) {
//       console.log('📱 Skipping group initialization: already running or no groups');
//       return;
//     }
//     isInitializingGroups.current = true;
//     console.log('📱 Initializing groups for user:', user.id);
//     initializeGroups(user.groups)
//       .then(() => {
//         console.log('📱 Groups initialized successfully');
//       })
//       .catch((err) => {
//         console.error('📱 Group initialization error:', err);
//       })
//       .finally(() => {
//         isInitializingGroups.current = false;
//       });
//   }, [user?.groups, initializeGroups]);

//   // Initialize chat metadata and subscriptions
//   const initializeChat = useCallback(async () => {
//     if (isInitializingChat.current || !user?.id) {
//       console.log('💬 Skipping chat initialization: already running or no user');
//       return;
//     }
    
//     isInitializingChat.current = true;
//     try {
//       console.log('💬 Initializing chat data for user:', user.id);
//       await initializeMetadata(user.id); // Initialize metadata first
//       fetchChats(user.id); // Set up real-time chat subscription
//       console.log('💬 Chat system initialized successfully');
//     } catch (err) {
//       console.error('💬 Chat initialization error:', err);
//     } finally {
//       isInitializingChat.current = false;
//     }
//   }, [user?.id, initializeMetadata, fetchChats]);

//   // Cleanup chat subscriptions on unmount
//   useEffect(() => {
//     return () => {
//       cleanupChats();
//     };
//   }, [cleanupChats]);

//   // Initialize auth, groups, and chat when component mounts
//   useEffect(() => {
//     const initAll = async () => {
//       try {
//         console.log('🚀 Initializing all stores...');
//         await initialize();
        
//         if (user?.id) {
//           // Initialize chat and groups in parallel
//           await Promise.all([
//             initializeChat(),
//             user.groups ? debouncedInitializeGroups() : Promise.resolve()
//           ]);
//         }
        
//         setIsReady(true);
//       } catch (error) {
//         console.error('❌ Initialization failed:', error);
//         setRedirectTo('/(auth)/welcome');
//         setIsReady(true);
//       }
//     };

//     initAll();
//   }, [initialize, debouncedInitializeGroups, initializeChat]);

  
//   // Determine navigation route based on auth state
//   useEffect(() => {
//     if (!isInitialized || !isReady) {
//       console.log('⏳ Waiting for auth initialization...');
//       return;
//     }

//     console.log('🔍 Navigation decision - States:', {
//       isAuthenticated,
//       isProfileComplete,
//       isCollegeSelected,
//       isInitialized,
//       groupLoading,
//       chatInitialized,
//     });

//     // Navigation logic
//     if (isAuthenticated === false) {
//       console.log('➡️ Not authenticated, going to welcome');
//       setRedirectTo('/(auth)/welcome');
//     } else {
//       console.log('➡️ Fully authenticated, going to home');
//       setRedirectTo('/(root)/(tabs)/home');
//     }
//   }, [isAuthenticated, isProfileComplete, isCollegeSelected, isInitialized, isReady, groupLoading, chatInitialized]);

//   // Show loader while determining navigation or stores are loading
//   if (!isInitialized || !isReady || !redirectTo || groupLoading || !chatInitialized || chatLoading) {
//     return <Loader />;
//   }

//   // Handle initialization errors
//   if (groupError) {
//     return (
//       <View style={styles.wrapper}>
//         <Text style={styles.text}>Error loading data: {groupError}</Text>
//         <Text style={[styles.text, { fontSize: 16, marginTop: 16 }]}>Please try again later.</Text>
//       </View>
//     );
//   }

//   console.log('🎯 Redirecting to:', redirectTo);
//   return <Redirect href={redirectTo} />;
// }

// const styles = StyleSheet.create({
//   wrapper: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     flex: 1,
//     backgroundColor: '#000',
//   },
//   text: {
//     fontSize: 20,
//     fontWeight: 'bold',
//     color: '#fff',
//     fontFamily: 'GeneralSans-Bold',
//   },
// });

// // // import React from 'react';
// // // import { Redirect } from 'expo-router';

// // // export default function Index() {
// // //   // Redirect to your desired initial route, e.g., welcome or login
// // //   return <Redirect href="/(auth)/welcome" />;
// // // }
// // import React, { useEffect, useState } from 'react';
// // import { View, Text, StyleSheet, Animated, Image } from 'react-native';
// // import { useAuth } from '../context/authContext';
// // import { Redirect } from 'expo-router';
// // import { useAuthStore } from '../stores/useAuthStore';

// // const Loader = () => {
// //   const loadingAnimation = new Animated.Value(0);

// //   React.useEffect(() => {
// //     Animated.loop(
// //       Animated.sequence([
// //         Animated.timing(loadingAnimation, {
// //           toValue: 1,
// //           duration: 3500,
// //           useNativeDriver: false,
// //         }),
// //         Animated.timing(loadingAnimation, {
// //           toValue: 0,
// //           duration: 0,
// //           useNativeDriver: false,
// //         }),
// //       ])
// //     ).start();
// //   }, [loadingAnimation]);

// //   return (
// //     <View style={styles.wrapper}>
// //       <Animated.Text
// //         style={[
// //           styles.text,
// //           {
// //             opacity: loadingAnimation.interpolate({
// //               inputRange: [0, 1],
// //               outputRange: [0.3, 1],
// //             }),
// //           },
// //         ]}
// //       >
// //         Loading...
// //       </Animated.Text>
// //     </View>
// //   );
// // };
// // export default function IndexPage() {



// //   const { isAuthenticated, isProfileComplete, isCollegeSelected } = useAuthStore();
// //   const [shouldRedirect, setShouldRedirect] = useState(false);
// //   const [redirectTo, setRedirectTo] = useState('');
// // console.log('isAuthenticated', isAuthenticated);
// // console.log('isProfileComplete', isProfileComplete);
// // console.log('isCollegeSelected', isCollegeSelected);

// //   // useEffect(() => {
// //   //   // Initialize auth store on first load
// //   //   useAuthStore.getState().initialize();
// //   // }, []);

// //   useEffect(() => {
// //     // Add a delay to ensure all auth states are properly initialized and prevent race conditions
// //     const timer = setTimeout(() => {
// //       console.log('🔍 Navigation decision - Auth states:', {
// //         isAuthenticated,
// //         isProfileComplete,
// //         isCollegeSelected
// //       });

// //       // Only redirect when we have clear states to avoid navigation conflicts
// //       if (isAuthenticated === false || isAuthenticated === undefined) {
// //         console.log('➡️ Not authenticated, going to welcome');
// //         setRedirectTo('/(auth)/welcome');
// //         setShouldRedirect(true);
// //       } else if (isAuthenticated === true) {
// //         if (isProfileComplete === false) {
// //           console.log('➡️ Profile incomplete, going to onboarding');
// //           setRedirectTo('/(auth)/onboarding');
// //           setShouldRedirect(true);
// //         } else if (isProfileComplete === true) {
// //           console.log('➡️ Profile complete, going to home');
// //           setRedirectTo('/(root)/(tabs)/home');
// //           setShouldRedirect(true);
// //         } else {
// //           // If profile completion state is undefined, wait longer
// //           console.log('⏳ Profile completion state undefined, waiting...');
// //         }
// //       } else {
// //         console.log('🔄 Auth state still undefined, showing loader');
// //       }
// //     }, 250); // Increased delay to prevent race conditions

// //     return () => clearTimeout(timer);
// //   }, [isAuthenticated, isProfileComplete, isCollegeSelected]);
// //   // Show loading while determining where to navigate
// //   if (isAuthenticated === undefined || !shouldRedirect) {
// //     return <Loader />;
// //   }
// //   console.log('redirectTo', redirectTo);
// //   // Safe redirect after state is determined
// //   return <Redirect href={redirectTo} />;
// // }

// // const styles = StyleSheet.create({
// //   wrapper: {
// //     alignItems: 'center',
// //     justifyContent: 'center',
// //     flex: 1,
// //     backgroundColor: '#000000', // Match black theme
// //   },
// //   image: {
// //     width: 200,
// //     height: 200,
// //     marginBottom: 20,
// //   },
// //   text: {
// //     fontSize: 20,
// //     fontWeight: 'bold',
// //     color: '#fff',
// //   },
// // });

// import React, { useEffect, useState } from 'react';
// import { View, StyleSheet, Animated, Text } from 'react-native';
// import { Redirect } from 'expo-router';
// import { useAuthStore } from '../stores/useAuthStore';

// const Loader = () => {
//   const loadingAnimation = new Animated.Value(0);

//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(loadingAnimation, {
//           toValue: 1,
//           duration: 1500,
//           useNativeDriver: false,
//         }),
//         Animated.timing(loadingAnimation, {
//           toValue: 0,
//           duration: 0,
//           useNativeDriver: false,
//         }),
//       ])
//     ).start();
//   }, []);

//   return (
//     <View style={styles.wrapper}>
//       <Animated.Text
//         style={[
//           styles.text,
//           {
//             opacity: loadingAnimation.interpolate({
//               inputRange: [0, 1],
//               outputRange: [0.3, 1],
//             }),
//           },
//         ]}
//       >
//         Loading...
//       </Animated.Text>
//     </View>
//   );
// };

// export default function IndexPage() {
//   const { isAuthenticated, isProfileComplete, loading } = useAuthStore();
//   const [redirectTo, setRedirectTo] = useState(null);

//   useEffect(() => {
    
//     if (loading) return;

//     console.log('🔍 Navigation decision - Auth states:', {
//       isAuthenticated,
//       isProfileComplete
//     });

//     if (!isAuthenticated) {
//       setRedirectTo('/(auth)/welcome');
//     } else if (!isProfileComplete) {
//       setRedirectTo('/(auth)/onboarding');
//     } else {
//       setRedirectTo('/(root)/(tabs)/home');
//     }
//   }, [isAuthenticated, isProfileComplete, loading]);

//   if (loading || !redirectTo) return <Loader />;

//   return <Redirect href={redirectTo} />;
// }

// const styles = StyleSheet.create({
//   wrapper: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     flex: 1,
//     backgroundColor: '#000',
//   },
//   text: {
//     fontSize: 20,
//     fontWeight: 'bold',
//     color: '#fff',
//   },
// });
// app/index.js
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated, Text } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../stores/useAuthStore';

const Loader = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
    <Text style={{ color: '#fff', fontSize: 32, fontFamily: 'GeneralSans-Bold' }}>Socialz.</Text>
  </View>
);

export default function IndexPage() {
  const { 
    isAuthenticated, 
    isProfileComplete, 
    isCollegeSelected,
    isInitialized,
    initialize 
  } = useAuthStore();
  
  const [redirectTo, setRedirectTo] = useState(null);
  const [isReady, setIsReady] = useState(false);

  // Initialize auth store when component mounts
  useEffect(() => {
    const initAuth = async () => {
      try {
        console.log('🚀 Initializing auth store...');
        await initialize();
        setIsReady(true);
      } catch (error) {
        console.error('❌ Auth initialization failed:', error);
        // Fallback to unauthenticated state
        setRedirectTo('/(auth)/welcome');
        setIsReady(true);
      }
    };

    initAuth();
  }, [initialize]);

  // Determine navigation route based on auth state
  useEffect(() => {
    // Don't proceed until auth is initialized and ready
    if (!isInitialized || !isReady) {
      console.log('⏳ Waiting for auth initialization...');
      return;
    }

    console.log('🔍 Navigation decision - Auth states:', {
      isAuthenticated,
      isProfileComplete,
      isCollegeSelected,
      isInitialized
    });

    // Navigation logic
    if (isAuthenticated === false) {
      console.log('➡️ Not authenticated, going to welcome');
      setRedirectTo('/(auth)/welcome');
    } else {   
        console.log('➡️ Fully authenticated, going to home');
        setRedirectTo('/(root)/(tabs)/home');  
    }
  }, [isAuthenticated, isProfileComplete, isCollegeSelected, isInitialized, isReady]);

  // Show loader while determining navigation
  if (!isInitialized || !isReady || !redirectTo) {
    return <Loader />;
  }

  console.log('🎯 Redirecting to:', redirectTo);
  return <Redirect href={redirectTo} />;
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    backgroundColor: '#000',
  },
  text: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
});