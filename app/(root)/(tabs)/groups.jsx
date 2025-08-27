import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  Modal,
  SafeAreaView,
  Dimensions,
  Text,
  ActivityIndicator,
  Alert,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useNavigation, router } from 'expo-router';
import { useAuthStore } from '../../../stores/useAuthStore';
import { supabase } from '../../../config/supabaseConfig';
import { AppText } from '../../_layout';
import networkErrorHandler from '../../../utiles/networkErrorHandler';
import { Fonts, TextStyles } from '../../../constants/Fonts';
import { scaleSize, verticalScale } from '../../../utiles/common';
import { useFocusEffect } from '@react-navigation/native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import CustomAlert from '../../../components/CustomAlert';
import { useGroupStore } from '../../../stores/useGroupStore';

const { width } = Dimensions.get('window');
const SPACING = 10;

const COLORS = {
  background: '#000000',
  cardBg: '#111111',
  text: '#FFFFFF',
  textSecondary: '#A1A1AA',
  accent: '#8B5CF6',
  border: '#27272A',
  shadow: 'rgba(0, 0, 0, 0.3)',
  headerBg: '#111111',
  inputBg: '#1A1A1A',
};

const DEFAULT_GROUPS = [
  { id: 'projects', name: 'Higher studies', image: require('../../../assets/images/placements.jpeg') },
  { id: 'movies', name: 'Movies', image: require('../../../assets/images/CINEMA.jpeg') },
  { id: 'Fest&Events', name: 'Fest&Events', image: require('../../../assets/images/Events.jpeg') },
  { id: 'placements', name: 'Placements', image: require('../../../assets/images/Placementss.jpeg') },
  { id: 'gaming', name: 'Gaming', image: require('../../../assets/images/Gaming.jpeg') },
  { id: 'coding', name: 'Coding', image: require('../../../assets/images/alogrithm.jpeg') },
];

export default function GroupList() {
  const { user } = useAuthStore();
  const { 
    groups, 
    cachedMessages, 
    loading: storeLoading, 
    initializeGroups, 
    joinGroup: storeJoinGroup,
    subscribeToMessages,
    unsubscribeFromMessages
  } = useGroupStore();
  
  const [joinModalVisible, setJoinModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [joiningGroup, setJoiningGroup] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const isMounted = useRef(true);

  // Initialize groups when component mounts or user changes
  useEffect(() => {
    if (user?.id) {
      initializeGroups(user.groups || []);
    }
  }, [user?.id, initializeGroups]);

  const showCustomAlert = (title, message) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (user?.id) {
      await initializeGroups(user.groups || []);
    }
    setRefreshing(false);
  }, [user?.id, initializeGroups]);

  const isUserInGroup = useCallback((groupId) => {
    return user?.groups?.includes(groupId) || false;
  }, [user?.groups]);

  const handleGroupPress = (group) => {
    if (!user) {
      showCustomAlert('Error', 'Please log in to join or access groups.');
      return;
    }
    
    if (isUserInGroup(group.id)) {
      // Subscribe to messages when entering group
      subscribeToMessages(group.id);
      
      router.push({
        pathname: '/(root)/groupRoom',
        params: {
          groupId: group.id,
          groupName: group.name,
          groupImage: group.image,
        },
      });
    } else {
      setSelectedGroup(group);
      setJoinModalVisible(true);
    }
  };

  const handleJoinGroup = async () => {
    if (!user?.id || !selectedGroup) {
      showCustomAlert('Error', 'Unable to join group. Please try again.');
      return;
    }
    
    setJoiningGroup(true);
    try {
      await storeJoinGroup(user.id, selectedGroup.id);
      
      // Update local user state
      const updatedGroups = [...(user.groups || []), selectedGroup.id];
      const { updateUserDetails } = useAuthStore.getState();
      await updateUserDetails({ groups: updatedGroups });
      
      setJoinModalVisible(false);
      setSelectedGroup(null);
      
      // Subscribe to messages for the newly joined group
      subscribeToMessages(selectedGroup.id);
      
      router.push({
        pathname: '/(root)/groupRoom',
        params: {
          groupId: selectedGroup.id,
          groupName: selectedGroup.name,
          groupImage: selectedGroup.image,
        },
      });
    } catch (error) {
      networkErrorHandler.showErrorToUser(error);
      showCustomAlert('Error', 'Failed to join group. Please try again.');
    } finally {
      setJoiningGroup(false);
    }
  };

  // Clean up subscriptions when component unmounts
  useEffect(() => {
    return () => {
      // Unsubscribe from all groups when leaving the groups list
      Object.keys(groups).forEach(groupId => {
        unsubscribeFromMessages(groupId);
      });
    };
  }, [unsubscribeFromMessages]);

  // Rest of your component remains the same...
  // GroupGridItem, CustomGrid, JoinGroupModal, etc.


  {/* handleLeaveGroup removed - leave functionality moved to groupRoom */}

  const GroupGridItem = ({ item, style }) => (
    <View>
      <TouchableOpacity
        onPress={() => handleGroupPress(item)}
        style={{
          width: style.width,
          height: style.height,
          marginBottom: SPACING,
          borderRadius: 20,
          overflow: 'hidden',
          shadowColor: COLORS.shadow,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.5,
          shadowRadius: 10,
          elevation: 5,
        }}
      >
        <Image
          source={item.image}
          style={{ flex: 1, width: '100%', height: '100%', position: 'absolute' }}
          resizeMode="cover"
        />
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            padding: 16,
          }}
        >
          <AppText
            style={{
              color: COLORS.text,
              fontSize: 20,
              fontFamily: Fonts.GeneralSans.Bold,
              marginBottom: 4,
            }}
          >
            {item.name}
          </AppText>
          {isUserInGroup(item.id) && (
            <View
              style={{
                backgroundColor: COLORS.accent,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 12,
                alignSelf: 'flex-start',
                marginTop: 6,
              }}
            >
              <AppText
                style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontFamily: Fonts.GeneralSans.Semibold,
                }}
              >
                Member
              </AppText>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );

  const CustomGrid = () => {
    const itemWidth = (width - 3 * SPACING) / 2;
    const largeItemWidth = width - 2 * SPACING;

    return (
      <View style={{ flexDirection: 'column', padding: SPACING }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <GroupGridItem item={DEFAULT_GROUPS[0]} style={{ width: itemWidth, height: 180 }} />
          <GroupGridItem item={DEFAULT_GROUPS[1]} style={{ width: itemWidth, height: 180 }} />
        </View>
        <GroupGridItem item={DEFAULT_GROUPS[2]} style={{ width: largeItemWidth, height: 200 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <GroupGridItem item={DEFAULT_GROUPS[3]} style={{ width: itemWidth, height: 180 }} />
          <GroupGridItem item={DEFAULT_GROUPS[4]} style={{ width: itemWidth, height: 180 }} />
        </View>
        <GroupGridItem item={DEFAULT_GROUPS[5]} style={{ width: largeItemWidth, height: 200 }} />
      </View>
    );
  };

  const JoinGroupModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={joinModalVisible}
      onRequestClose={() => !joiningGroup && setJoinModalVisible(false)}
    >
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.8)',
        }}
      >
        <View
          style={{
            width: '90%',
            backgroundColor: COLORS.cardBg,
            borderRadius: 20,
            padding: 24,
            shadowColor: COLORS.shadow,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.5,
            shadowRadius: 15,
            elevation: 10,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
          }}
        >
          <AppText
            style={{
              fontSize: 22,
              fontFamily: Fonts.GeneralSans.Bold,
              color: COLORS.text,
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            Join {selectedGroup?.name} Group
          </AppText>
          <AppText
            style={{
              color: COLORS.textSecondary,
              textAlign: 'center',
              marginBottom: 24,
              fontSize: 15,
              lineHeight: 22,
            }}
          >
            Disclaimer: This space is for {selectedGroup?.name.toLowerCase()} discussions only. Keep conversations relevant and respectful.
          </AppText>
          {joiningGroup && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <ActivityIndicator color={COLORS.accent} size="small" />
              <AppText
                style={{
                  color: COLORS.textSecondary,
                  marginLeft: 8,
                  fontSize: 14,
                }}
              >
                Joining group...
              </AppText>
            </View>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <TouchableOpacity
              onPress={() => !joiningGroup && setJoinModalVisible(false)}
              style={{
                flex: 1,
                marginRight: 8,
                padding: 16,
                borderRadius: 16,
                backgroundColor: COLORS.inputBg,
                alignItems: 'center',
                opacity: joiningGroup ? 0.5 : 1,
              }}
              disabled={joiningGroup}
            >
              <AppText
                style={{
                  color: COLORS.text,
                  fontFamily: Fonts.GeneralSans.Semibold,
                  fontSize: 16,
                }}
              >
                Cancel
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleJoinGroup}
              style={{
                flex: 1,
                marginLeft: 8,
                padding: 16,
                borderRadius: 16,
                backgroundColor: COLORS.accent,
                alignItems: 'center',
                opacity: joiningGroup ? 0.5 : 1,
              }}
              disabled={joiningGroup}
            >
              <AppText style={{ color: '#FFFFFF', fontFamily: Fonts.GeneralSans.Semibold, fontSize: 16 }}>
                {joiningGroup ? 'Joining...' : 'Join Group'}
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  {/* LeaveGroupModal removed - leave functionality moved to groupRoom */}

  if (storeLoading) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: COLORS.background,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <Text
            style={{
              fontSize: scaleSize(32),
              color: '#FFFFFF',
              fontFamily: Fonts.GeneralSans.Medium,
              marginRight: 2,
              letterSpacing: -1,
            }}
          >
            Socialz.
          </Text>
          <Text
            style={{
              color: '#A1A1AA',
              fontSize: scaleSize(18),
              marginTop: 8,
              fontFamily: Fonts.GeneralSans.Medium,
            }}
          >
            Loading...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 20,
          alignItems: 'center',
          shadowColor: COLORS.shadow,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.8,
          shadowRadius: 10,
          elevation: 5,
        }}
      >
        <AppText style={TextStyles.h1}>Spaces</AppText>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
            colors={[COLORS.accent]}
          />
        }
      >
        <CustomGrid />
      </ScrollView>
      <JoinGroupModal />
      <CustomAlert
        visible={alertVisible}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
      {/* Removed LeaveGroupModal - leave functionality moved to groupRoom */}
    </SafeAreaView>
  );
}

// import React, { useState, useEffect, useCallback, useRef } from 'react';
// import {
//   View,
//   TouchableOpacity,
//   Image,
//   Modal,
//   SafeAreaView,
//   Dimensions,
//   Text,
//   ActivityIndicator,
//   ScrollView,
//   RefreshControl,
// } from 'react-native';
// import { useNavigation, router } from 'expo-router';
// import { useAuthStore } from '../../../stores/useAuthStore';
// import { useGroupStore } from '../../../stores/useGroupStore';
// import { AppText } from '../../_layout';
// import networkErrorHandler from '../../../utiles/networkErrorHandler';
// import { Fonts, TextStyles } from '../../../constants/Fonts';
// import { scaleSize, verticalScale } from '../../../utiles/common';
// import { useFocusEffect } from '@react-navigation/native';
// import Animated, { FadeInUp } from 'react-native-reanimated';
// import CustomAlert from '../../../components/CustomAlert';

// const { width } = Dimensions.get('window');
// const SPACING = 10;

// const COLORS = {
//   background: '#000000',
//   cardBg: '#111111',
//   text: '#FFFFFF',
//   textSecondary: '#A1A1AA',
//   accent: '#8B5CF6',
//   border: '#27272A',
//   shadow: 'rgba(0, 0, 0, 0.3)',
//   headerBg: '#111111',
//   inputBg: '#1A1A1A',
// };

// export default function GroupList() {
//   const { user } = useAuthStore();
//   const { groups, loading, error, initializeGroups, joinGroup, online } = useGroupStore();
//   const [joinModalVisible, setJoinModalVisible] = useState(false);
//   const [joiningGroup, setJoiningGroup] = useState(false);
//   const [selectedGroup, setSelectedGroup] = useState(null);
//   const [refreshing, setRefreshing] = useState(false);
//   const [alertVisible, setAlertVisible] = useState(false);
//   const [alertTitle, setAlertTitle] = useState('');
//   const [alertMessage, setAlertMessage] = useState('');
//   const navigation = useNavigation();
//   const isMounted = useRef(true);

//   const showCustomAlert = (title, message) => {
//     setAlertTitle(title);
//     setAlertMessage(message);
//     setAlertVisible(true);
//   };

//   // Initialize groups on mount
//   useEffect(() => {
//     if (user?.groups) {
//       initializeGroups(user.groups);
//     }
//     return () => {
//       isMounted.current = false;
//     };
//   }, [user?.groups, initializeGroups]);

//   // Refresh groups on focus
//   useFocusEffect(
//     useCallback(() => {
//       if (user?.groups) {
//         initializeGroups(user.groups);
//       }
//     }, [user?.groups, initializeGroups])
//   );

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     if (user?.groups && online) {
//       await initializeGroups(user.groups);
//     }
//     setRefreshing(false);
//   }, [user?.groups, online, initializeGroups]);

//   const isUserInGroup = useCallback(
//     (groupId) => {
//       return user?.groups?.includes(groupId) || false;
//     },
//     [user?.groups]
//   );

//   const handleGroupPress = (group) => {
//     if (!user) {
//       showCustomAlert('Error', 'Please log in to join or access groups.');
//       return;
//     }

//     if (isUserInGroup(group.id)) {
//       router.push({
//         pathname: '/(root)/groupRoom',
//         params: {
//           groupId: group.id,
//           groupName: group.name,
//           groupImage: group.image ? group.image.toString() : '',
//           userGroups: JSON.stringify(user.groups || []),
//           userId: user.id,
//         },
//       });
//     } else {
//       setSelectedGroup(group);
//       setJoinModalVisible(true);
//     }
//   };

//   const handleJoinGroup = async () => {
//     if (!user?.id || !selectedGroup) {
//       showCustomAlert('Error', 'Unable to join group. Please try again.');
//       return;
//     }
//     setJoiningGroup(true);
//     try {
//       await joinGroup(user.id, selectedGroup.id);
//       if (isMounted.current) {
//         setJoinModalVisible(false);
//         setSelectedGroup(null);
//         router.push({
//           pathname: '/(root)/groupRoom',
//           params: {
//             groupId: selectedGroup.id,
//             groupName: selectedGroup.name,
//             groupImage: selectedGroup.image ? selectedGroup.image.toString() : '',
//             userGroups: JSON.stringify([...(user.groups || []), selectedGroup.id]),
//             userId: user.id,
//           },
//         });
//       }
//     } catch (error) {
//       networkErrorHandler.showErrorToUser(error);
//       showCustomAlert('Error', 'Failed to join group. Please try again.');
//     } finally {
//       setJoiningGroup(false);
//     }
//   };

//   const GroupGridItem = ({ item, style }) => (
//     <Animated.View entering={FadeInUp.delay(100 * Object.values(groups).indexOf(item)).duration(300)}>
//       <TouchableOpacity
//         onPress={() => handleGroupPress(item)}
//         style={{
//           width: style.width,
//           height: style.height,
//           marginBottom: SPACING,
//           borderRadius: 20,
//           overflow: 'hidden',
//           shadowColor: COLORS.shadow,
//           shadowOffset: { width: 0, height: 4 },
//           shadowOpacity: 0.5,
//           shadowRadius: 10,
//           elevation: 5,
//         }}
//       >
//         <Image
//           source={item.image || require('../../../assets/images/Default.webp')}
//           style={{ flex: 1, width: '100%', height: '100%', position: 'absolute' }}
//           resizeMode="cover"
//         />
//         <View
//           style={{
//             position: 'absolute',
//             bottom: 0,
//             left: 0,
//             right: 0,
//             backgroundColor: 'rgba(0,0,0,0.6)',
//             padding: 16,
//           }}
//         >
//           <AppText
//             style={{
//               color: COLORS.text,
//               fontSize: 20,
//               fontFamily: Fonts.GeneralSans.Bold,
//               marginBottom: 4,
//             }}
//           >
//             {item.name}
//           </AppText>
//           <AppText
//             style={{
//               color: COLORS.textSecondary,
//               fontSize: 12,
//               fontFamily: Fonts.GeneralSans.Regular,
//             }}
//           >
//             {item.memberCount} members • Last: {item.lastMessage || 'No messages'}
//           </AppText>
//           {item.unreadCount > 0 && (
//             <AppText
//               style={{
//                 color: COLORS.accent,
//                 fontSize: 12,
//                 fontFamily: Fonts.GeneralSans.Medium,
//                 marginTop: 4,
//               }}
//             >
//               {item.unreadCount} new messages
//             </AppText>
//           )}
//           {isUserInGroup(item.id) && (
//             <View
//               style={{
//                 backgroundColor: COLORS.accent,
//                 paddingHorizontal: 8,
//                 paddingVertical: 4,
//                 borderRadius: 12,
//                 alignSelf: 'flex-start',
//                 marginTop: 6,
//               }}
//             >
//               <AppText
//                 style={{
//                   color: '#FFFFFF',
//                   fontSize: 12,
//                   fontFamily: Fonts.GeneralSans.Semibold,
//                 }}
//               >
//                 Member
//               </AppText>
//             </View>
//           )}
//         </View>
//       </TouchableOpacity>
//     </Animated.View>
//   );

//   const CustomGrid = () => {
//     const itemWidth = (width - 3 * SPACING) / 2;
//     const largeItemWidth = width - 2 * SPACING;
//     const groupList = Object.values(groups);

//     return (
//       <View style={{ flexDirection: 'column', padding: SPACING }}>
//         <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//           {groupList[0] && <GroupGridItem item={groupList[0]} style={{ width: itemWidth, height: 180 }} />}
//           {groupList[1] && <GroupGridItem item={groupList[1]} style={{ width: itemWidth, height: 180 }} />}
//         </View>
//         {groupList[2] && <GroupGridItem item={groupList[2]} style={{ width: largeItemWidth, height: 200 }} />}
//         <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//           {groupList[3] && <GroupGridItem item={groupList[3]} style={{ width: itemWidth, height: 180 }} />}
//           {groupList[4] && <GroupGridItem item={groupList[4]} style={{ width: itemWidth, height: 180 }} />}
//         </View>
//         {groupList[5] && <GroupGridItem item={groupList[5]} style={{ width: largeItemWidth, height: 200 }} />}
//       </View>
//     );
//   };

//   const JoinGroupModal = () => (
//     <Modal
//       animationType="fade"
//       transparent={true}
//       visible={joinModalVisible}
//       onRequestClose={() => !joiningGroup && setJoinModalVisible(false)}
//     >
//       <View
//         style={{
//           flex: 1,
//           justifyContent: 'center',
//           alignItems: 'center',
//           backgroundColor: 'rgba(0,0,0,0.8)',
//         }}
//       >
//         <View
//           style={{
//             width: '90%',
//             backgroundColor: COLORS.cardBg,
//             borderRadius: 20,
//             padding: 24,
//             shadowColor: COLORS.shadow,
//             shadowOffset: { width: 0, height: 8 },
//             shadowOpacity: 0.5,
//             shadowRadius: 15,
//             elevation: 10,
//             borderWidth: 1,
//             borderColor: 'rgba(255,255,255,0.1)',
//           }}
//         >
//           <AppText
//             style={{
//               fontSize: 22,
//               fontFamily: Fonts.GeneralSans.Bold,
//               color: COLORS.text,
//               textAlign: 'center',
//               marginBottom: 8,
//             }}
//           >
//             Join {selectedGroup?.name} Group
//           </AppText>
//           <AppText
//             style={{
//               color: COLORS.textSecondary,
//               textAlign: 'center',
//               marginBottom: 24,
//               fontSize: 15,
//               lineHeight: 22,
//             }}
//           >
//             Disclaimer: This space is for {selectedGroup?.name.toLowerCase()} discussions only. Keep conversations relevant and respectful.
//           </AppText>
//           {joiningGroup && (
//             <View
//               style={{
//                 flexDirection: 'row',
//                 alignItems: 'center',
//                 justifyContent: 'center',
//                 marginBottom: 20,
//               }}
//             >
//               <ActivityIndicator color={COLORS.accent} size="small" />
//               <AppText
//                 style={{
//                   color: COLORS.textSecondary,
//                   marginLeft: 8,
//                   fontSize: 14,
//                 }}
//               >
//                 Joining group...
//               </AppText>
//             </View>
//           )}
//           <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//             <TouchableOpacity
//               onPress={() => !joiningGroup && setJoinModalVisible(false)}
//               style={{
//                 flex: 1,
//                 marginRight: 8,
//                 padding: 16,
//                 borderRadius: 16,
//                 backgroundColor: COLORS.inputBg,
//                 alignItems: 'center',
//                 opacity: joiningGroup ? 0.5 : 1,
//               }}
//               disabled={joiningGroup}
//             >
//               <AppText
//                 style={{
//                   color: COLORS.text,
//                   fontFamily: Fonts.GeneralSans.Semibold,
//                   fontSize: 16,
//                 }}
//               >
//                 Cancel
//               </AppText>
//             </TouchableOpacity>
//             <TouchableOpacity
//               onPress={handleJoinGroup}
//               style={{
//                 flex: 1,
//                 marginLeft: 8,
//                 padding: 16,
//                 borderRadius: 16,
//                 backgroundColor: COLORS.accent,
//                 alignItems: 'center',
//                 opacity: joiningGroup ? 0.5 : 1,
//               }}
//               disabled={joiningGroup}
//             >
//               <AppText style={{ color: '#FFFFFF', fontFamily: Fonts.GeneralSans.Semibold, fontSize: 16 }}>
//                 {joiningGroup ? 'Joining...' : 'Join Group'}
//               </AppText>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>
//     </Modal>
//   );

//   if (loading) {
//     return (
//       <SafeAreaView
//         style={{
//           flex: 1,
//           backgroundColor: COLORS.background,
//           justifyContent: 'center',
//           alignItems: 'center',
//         }}
//       >
//         <View style={{ alignItems: 'center', marginBottom: 24 }}>
//           <Text
//             style={{
//               fontSize: scaleSize(32),
//               color: '#FFFFFF',
//               fontFamily: Fonts.GeneralSans.Medium,
//               marginRight: 2,
//               letterSpacing: -1,
//             }}
//           >
//             Socialz.
//           </Text>
//           <Text
//             style={{
//               color: '#A1A1AA',
//               fontSize: scaleSize(18),
//               marginTop: 8,
//               fontFamily: Fonts.GeneralSans.Medium,
//             }}
//           >
//             {online ? 'Loading...' : 'Offline: Showing cached groups'}
//           </Text>
//         </View>
//       </SafeAreaView>
//     );
//   }

//   if (error) {
//     return (
//       <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
//         <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
//           <AppText style={{ color: COLORS.textMuted, fontFamily: Fonts.GeneralSans.Regular }}>
//             Error: {error}
//           </AppText>
//         </View>
//       </SafeAreaView>
//     );
//   }

//   return (
//     <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
//       <View
//         style={{
//           paddingHorizontal: 20,
//           paddingVertical: 20,
//           alignItems: 'center',
//           shadowColor: COLORS.shadow,
//           shadowOffset: { width: 0, height: 2 },
//           shadowOpacity: 0.8,
//           shadowRadius: 10,
//           elevation: 5,
//         }}
//       >
//         <AppText style={TextStyles.h1}>Spaces</AppText>
//       </View>
//       <ScrollView
//         contentContainerStyle={{ paddingBottom: 100 }}
//         showsVerticalScrollIndicator={false}
//         style={{ flex: 1 }}
//         refreshControl={
//           <RefreshControl
//             refreshing={refreshing}
//             onRefresh={onRefresh}
//             tintColor={COLORS.accent}
//             colors={[COLORS.accent]}
//           />
//         }
//       >
//         <CustomGrid />
//       </ScrollView>
//       <JoinGroupModal />
//       <CustomAlert
//         visible={alertVisible}
//         title={alertTitle}
//         message={alertMessage}
//         onClose={() => setAlertVisible(false)}
//       />
//     </SafeAreaView>
//   );
// }

// import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
// import {
//   View,
//   TouchableOpacity,
//   Image,
//   Modal,
//   SafeAreaView,
//   Dimensions,
//   Text,
//   ActivityIndicator,
//   ScrollView,
//   RefreshControl,
// } from 'react-native';
// import { useNavigation, router } from 'expo-router';
// import { useAuthStore } from '../../../stores/useAuthStore';
// import { useGroupStore } from '../../../stores/useGroupStore';
// import { AppText } from '../../_layout';
// import networkErrorHandler from '../../../utiles/networkErrorHandler';
// import { Fonts, TextStyles } from '../../../constants/Fonts';
// import { scaleSize, verticalScale } from '../../../utiles/common';
// import { useFocusEffect } from '@react-navigation/native';
// import Animated, { FadeInUp } from 'react-native-reanimated';
// import CustomAlert from '../../../components/CustomAlert';

// const { width } = Dimensions.get('window');
// const SPACING = 10;

// const COLORS = {
//   background: '#000000',
//   cardBg: '#111111',
//   text: '#FFFFFF',
//   textSecondary: '#A1A1AA',
//   accent: '#8B5CF6',
//   border: '#27272A',
//   shadow: 'rgba(0, 0, 0, 0.3)',
//   headerBg: '#111111',
//   inputBg: '#1A1A1A',
// };

// // Simple error boundary component
// const ErrorBoundary = ({ children, onError }) => {
//   const [hasError, setHasError] = useState(false);

//   useEffect(() => {
//     if (hasError) {
//       onError();
//     }
//   }, [hasError, onError]);

//   if (hasError) {
//     return (
//       <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
//         <AppText style={{ color: COLORS.textMuted, fontFamily: Fonts.GeneralSans.Regular }}>
//           Something went wrong. Please try again.
//         </AppText>
//         <TouchableOpacity
//           onPress={() => setHasError(false)}
//           style={{
//             marginTop: 16,
//             padding: 12,
//             backgroundColor: COLORS.accent,
//             borderRadius: 8,
//           }}
//         >
//           <AppText style={{ color: '#FFFFFF', fontFamily: Fonts.GeneralSans.Medium }}>
//             Retry
//           </AppText>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   return children;
// };

// export default function GroupList() {
//   const { user } = useAuthStore();
//   const { groups, loading, error, initializeGroups, joinGroup, online } = useGroupStore();
//   const [joinModalVisible, setJoinModalVisible] = useState(false);
//   const [joiningGroup, setJoiningGroup] = useState(false);
//   const [selectedGroup, setSelectedGroup] = useState(null);
//   const [refreshing, setRefreshing] = useState(false);
//   const [alertVisible, setAlertVisible] = useState(false);
//   const [alertTitle, setAlertTitle] = useState('');
//   const [alertMessage, setAlertMessage] = useState('');
//   const navigation = useNavigation();
//   const isMounted = useRef(true);
//   const isInitializing = useRef(false); // Track initialization to prevent multiple calls

//   const showCustomAlert = (title, message) => {
//     setAlertTitle(title);
//     setAlertMessage(message);
//     setAlertVisible(true);
//   };

//   // Debounced initializeGroups to prevent rapid calls
//   const debouncedInitializeGroups = useCallback(() => {
//     if (isInitializing.current || !user?.groups) return;
//     isInitializing.current = true;
//     console.log('📱 Initializing groups for user:', user.id);
//     initializeGroups(user.groups)
//       .then(() => {
//         console.log('📱 Groups initialized successfully');
//       })
//       .catch((err) => {
//         console.error('📱 Group initialization error:', err);
//         showCustomAlert('Error', 'Failed to load groups. Please try again.');
//       })
//       .finally(() => {
//         if (isMounted.current) {
//           isInitializing.current = false;
//         }
//       });
//   }, [user?.groups, initializeGroups]);

//   // Initialize groups on mount
//   useEffect(() => {
//     if (!user?.groups) return;
//     debouncedInitializeGroups();
//     return () => {
//       isMounted.current = false;
//     };
//   }, [debouncedInitializeGroups]);

//   // Refresh groups on focus, but only if not already initializing
//   useFocusEffect(
//     useCallback(() => {
//       if (!user?.groups || isInitializing.current) return;
//       console.log('📱 Screen focused, checking for group updates');
//       debouncedInitializeGroups();
//     }, [debouncedInitializeGroups])
//   );

//   // Handle manual refresh
//   const onRefresh = useCallback(async () => {
//     if (!user?.groups || isInitializing.current) return;
//     setRefreshing(true);
//     console.log('📱 Manual refresh triggered');
//     await debouncedInitializeGroups();
//     setRefreshing(false);
//   }, [debouncedInitializeGroups]);

//   const isUserInGroup = useCallback(
//     (groupId) => {
//       return user?.groups?.includes(groupId) || false;
//     },
//     [user?.groups]
//   );

//   const handleGroupPress = (group) => {
//     if (!user) {
//       showCustomAlert('Error', 'Please log in to join or access groups.');
//       return;
//     }

//     if (isUserInGroup(group.id)) {
//       console.log('📱 Navigating to group room:', group.id);
//       router.push({
//         pathname: '/(root)/groupRoom',
//         params: {
//           groupId: group.id,
//           groupName: group.name,
//           groupImage: group.image ? group.image.toString() : '',
//           userGroups: JSON.stringify(user.groups || []),
//           userId: user.id,
//         },
//       });
//     } else {
//       console.log('📱 Opening join modal for group:', group.id);
//       setSelectedGroup(group);
//       setJoinModalVisible(true);
//     }
//   };

//   const handleJoinGroup = async () => {
//     if (!user?.id || !selectedGroup) {
//       showCustomAlert('Error', 'Unable to join group. Please try again.');
//       return;
//     }
//     setJoiningGroup(true);
//     console.log('📱 Joining group:', selectedGroup.id);
//     try {
//       await joinGroup(user.id, selectedGroup.id);
//       if (isMounted.current) {
//         setJoinModalVisible(false);
//         setSelectedGroup(null);
//         router.push({
//           pathname: '/(root)/groupRoom',
//           params: {
//             groupId: selectedGroup.id,
//             groupName: selectedGroup.name,
//             groupImage: selectedGroup.image ? selectedGroup.image.toString() : '',
//             userGroups: JSON.stringify([...(user.groups || []), selectedGroup.id]),
//             userId: user.id,
//           },
//         });
//       }
//     } catch (error) {
//       console.error('📱 Join group error:', error);
//       networkErrorHandler.showErrorToUser(error);
//       showCustomAlert('Error', 'Failed to join group. Please try again.');
//     } finally {
//       setJoiningGroup(false);
//     }
//   };

//   const handleErrorBoundary = () => {
//     console.error('📱 Error boundary triggered, resetting state');
//     setRefreshing(false);
//     setJoinModalVisible(false);
//     setJoiningGroup(false);
//     setSelectedGroup(null);
//     // Optionally trigger a re-initialization
//     if (user?.groups) {
//       debouncedInitializeGroups();
//     }
//   };

//   const GroupGridItem = ({ item, style }) => (
//     <Animated.View entering={FadeInUp.delay(100 * Object.values(groups).indexOf(item)).duration(300)}>
//       <TouchableOpacity
//         onPress={() => handleGroupPress(item)}
//         style={{
//           width: style.width,
//           height: style.height,
//           marginBottom: SPACING,
//           borderRadius: 20,
//           overflow: 'hidden',
//           shadowColor: COLORS.shadow,
//           shadowOffset: { width: 0, height: 4 },
//           shadowOpacity: 0.5,
//           shadowRadius: 10,
//           elevation: 5,
//         }}
//       >
//         <Image
//           source={item.image || require('../../../assets/images/Default.webp')}
//           style={{ flex: 1, width: '100%', height: '100%', position: 'absolute' }}
//           resizeMode="cover"
//         />
//         <View
//           style={{
//             position: 'absolute',
//             bottom: 0,
//             left: 0,
//             right: 0,
//             backgroundColor: 'rgba(0,0,0,0.6)',
//             padding: 16,
//           }}
//         >
//           <AppText
//             style={{
//               color: COLORS.text,
//               fontSize: 20,
//               fontFamily: Fonts.GeneralSans.Bold,
//               marginBottom: 4,
//             }}
//           >
//             {item.name}
//           </AppText>
//           <AppText
//             style={{
//               color: COLORS.textSecondary,
//               fontSize: 12,
//               fontFamily: Fonts.GeneralSans.Regular,
//             }}
//           >
//             {item.memberCount} members • Last: {item.lastMessage || 'No messages'}
//           </AppText>
//           {item.unreadCount > 0 && (
//             <AppText
//               style={{
//                 color: COLORS.accent,
//                 fontSize: 12,
//                 fontFamily: Fonts.GeneralSans.Medium,
//                 marginTop: 4,
//               }}
//             >
//               {item.unreadCount} new messages
//             </AppText>
//           )}
//           {isUserInGroup(item.id) && (
//             <View
//               style={{
//                 backgroundColor: COLORS.accent,
//                 paddingHorizontal: 8,
//                 paddingVertical: 4,
//                 borderRadius: 12,
//                 alignSelf: 'flex-start',
//                 marginTop: 6,
//               }}
//             >
//               <AppText
//                 style={{
//                   color: '#FFFFFF',
//                   fontSize: 12,
//                   fontFamily: Fonts.GeneralSans.Semibold,
//                 }}
//               >
//                 Member
//               </AppText>
//             </View>
//           )}
//         </View>
//       </TouchableOpacity>
//     </Animated.View>
//   );

//   const CustomGrid = () => {
//     const itemWidth = (width - 3 * SPACING) / 2;
//     const largeItemWidth = width - 2 * SPACING;
//     const groupList = Object.values(groups);

//     return (
//       <View style={{ flexDirection: 'column', padding: SPACING }}>
//         <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//           {groupList[0] && <GroupGridItem item={groupList[0]} style={{ width: itemWidth, height: 180 }} />}
//           {groupList[1] && <GroupGridItem item={groupList[1]} style={{ width: itemWidth, height: 180 }} />}
//         </View>
//         {groupList[2] && <GroupGridItem item={groupList[2]} style={{ width: largeItemWidth, height: 200 }} />}
//         <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//           {groupList[3] && <GroupGridItem item={groupList[3]} style={{ width: itemWidth, height: 180 }} />}
//           {groupList[4] && <GroupGridItem item={groupList[4]} style={{ width: itemWidth, height: 180 }} />}
//         </View>
//         {groupList[5] && <GroupGridItem item={groupList[5]} style={{ width: largeItemWidth, height: 200 }} />}
//       </View>
//     );
//   };

//   const JoinGroupModal = () => (
//     <Modal
//       animationType="fade"
//       transparent={true}
//       visible={joinModalVisible}
//       onRequestClose={() => !joiningGroup && setJoinModalVisible(false)}
//     >
//       <View
//         style={{
//           flex: 1,
//           justifyContent: 'center',
//           alignItems: 'center',
//           backgroundColor: 'rgba(0,0,0,0.8)',
//         }}
//       >
//         <View
//           style={{
//             width: '90%',
//             backgroundColor: COLORS.cardBg,
//             borderRadius: 20,
//             padding: 24,
//             shadowColor: COLORS.shadow,
//             shadowOffset: { width: 0, height: 8 },
//             shadowOpacity: 0.5,
//             shadowRadius: 15,
//             elevation: 10,
//             borderWidth: 1,
//             borderColor: 'rgba(255,255,255,0.1)',
//           }}
//         >
//           <AppText
//             style={{
//               fontSize: 22,
//               fontFamily: Fonts.GeneralSans.Bold,
//               color: COLORS.text,
//               textAlign: 'center',
//               marginBottom: 8,
//             }}
//           >
//             Join {selectedGroup?.name} Group
//           </AppText>
//           <AppText
//             style={{
//               color: COLORS.textSecondary,
//               textAlign: 'center',
//               marginBottom: 24,
//               fontSize: 15,
//               lineHeight: 22,
//             }}
//           >
//             Disclaimer: This space is for {selectedGroup?.name.toLowerCase()} discussions only. Keep conversations relevant and respectful.
//           </AppText>
//           {joiningGroup && (
//             <View
//               style={{
//                 flexDirection: 'row',
//                 alignItems: 'center',
//                 justifyContent: 'center',
//                 marginBottom: 20,
//               }}
//             >
//               <ActivityIndicator color={COLORS.accent} size="small" />
//               <AppText
//                 style={{
//                   color: COLORS.textSecondary,
//                   marginLeft: 8,
//                   fontSize: 14,
//                 }}
//               >
//                 Joining group...
//               </AppText>
//             </View>
//           )}
//           <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//             <TouchableOpacity
//               onPress={() => !joiningGroup && setJoinModalVisible(false)}
//               style={{
//                 flex: 1,
//                 marginRight: 8,
//                 padding: 16,
//                 borderRadius: 16,
//                 backgroundColor: COLORS.inputBg,
//                 alignItems: 'center',
//                 opacity: joiningGroup ? 0.5 : 1,
//               }}
//               disabled={joiningGroup}
//             >
//               <AppText
//                 style={{
//                   color: COLORS.text,
//                   fontFamily: Fonts.GeneralSans.Semibold,
//                   fontSize: 16,
//                 }}
//               >
//                 Cancel
//               </AppText>
//             </TouchableOpacity>
//             <TouchableOpacity
//               onPress={handleJoinGroup}
//               style={{
//                 flex: 1,
//                 marginLeft: 8,
//                 padding: 16,
//                 borderRadius: 16,
//                 backgroundColor: COLORS.accent,
//                 alignItems: 'center',
//                 opacity: joiningGroup ? 0.5 : 1,
//               }}
//               disabled={joiningGroup}
//             >
//               <AppText style={{ color: '#FFFFFF', fontFamily: Fonts.GeneralSans.Semibold, fontSize: 16 }}>
//                 {joiningGroup ? 'Joining...' : 'Join Group'}
//               </AppText>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>
//     </Modal>
//   );

//   if (loading) {
//     return (
//       <SafeAreaView
//         style={{
//           flex: 1,
//           backgroundColor: COLORS.background,
//           justifyContent: 'center',
//           alignItems: 'center',
//         }}
//       >
//         <View style={{ alignItems: 'center', marginBottom: 24 }}>
//           <Text
//             style={{
//               fontSize: scaleSize(32),
//               color: '#FFFFFF',
//               fontFamily: Fonts.GeneralSans.Medium,
//               marginRight: 2,
//               letterSpacing: -1,
//             }}
//           >
//             Socialz.
//           </Text>
//           <Text
//             style={{
//               color: '#A1A1AA',
//               fontSize: scaleSize(18),
//               marginTop: 8,
//               fontFamily: Fonts.GeneralSans.Medium,
//             }}
//           >
//             {online ? 'Loading...' : 'Offline: Showing cached groups'}
//           </Text>
//         </View>
//       </SafeAreaView>
//     );
//   }

//   return (
//     <ErrorBoundary onError={handleErrorBoundary}>
//       <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
//         <View
//           style={{
//             paddingHorizontal: 20,
//             paddingVertical: 20,
//             alignItems: 'center',
//             shadowColor: COLORS.shadow,
//             shadowOffset: { width: 0, height: 2 },
//             shadowOpacity: 0.8,
//             shadowRadius: 10,
//             elevation: 5,
//           }}
//         >
//           <AppText style={TextStyles.h1}>Spaces</AppText>
//         </View>
//         <ScrollView
//           contentContainerStyle={{ paddingBottom: 100 }}
//           showsVerticalScrollIndicator={false}
//           style={{ flex: 1 }}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={onRefresh}
//               tintColor={COLORS.accent}
//               colors={[COLORS.accent]}
//             />
//           }
//         >
//           <CustomGrid />
//         </ScrollView>
//         <JoinGroupModal />
//         <CustomAlert
//           visible={alertVisible}
//           title={alertTitle}
//           message={alertMessage}
//           onClose={() => setAlertVisible(false)}
//         />
//       </SafeAreaView>
//     </ErrorBoundary>
//   );

// }

