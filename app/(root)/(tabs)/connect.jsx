
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Modal,
  useColorScheme,
  StatusBar,
  Dimensions,
  RefreshControl
} from "react-native";
import { supabase } from "../../../config/supabaseConfig";
import { MaterialIcons, Ionicons, Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useSafeNavigation } from '../../../hooks/useSafeNavigation';
import networkErrorHandler from '../../../utiles/networkErrorHandler';
import { Fonts, TextStyles } from '../../../constants/Fonts';
import { scaleSize, verticalScale } from '../../../utiles/common';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useChatStore } from '../../../stores/useChatStore';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../../config/firebaseConfig";

// Theme context
const ThemeContext = React.createContext({
  isDarkMode: false,
  toggleTheme: () => {}
});

const lightTheme = {
  background: "#000000",
  surface: "#111111",
  primary: "#8B5CF6",
  secondary: "#27272A",
  text: "#FFFFFF",
  textSecondary: "#A1A1AA",
  border: "#27272A",
  accent: "#8B5CF6",
  cardShadow: "rgba(0, 0, 0, 0.3)",
};

const darkTheme = {
  background: "#000000",
  surface: "#111111",
  primary: "#8B5CF6",
  secondary: "#27272A",
  text: "#FFFFFF",
  textSecondary: "#A1A1AA",
  border: "#27272A",
  accent: "#8B5CF6",
  cardShadow: "rgba(0, 0, 0, 0.3)",
};

// Interests
const interests = [
  { id: 'music', label: 'Music Vibes', icon: '🎧' },
  { id: 'anime', label: 'Anime Fan', icon: '🌀' },
  { id: 'kdrama', label: 'K-Drama Lover', icon: 'K' },
  { id: 'photography', label: 'Shutterbug', icon: '📸' },
  { id: 'movies', label: 'Movie Buff', icon: '🎬' },
  { id: 'cricket', label: 'Cricket Fever', icon: '🏏' },
  { id: 'coding', label: 'Code Wizard', icon: '💻' },
  { id: 'gym', label: 'Gym Mode On', icon: '🏋️' },
  { id: 'dance', label: 'Dance Floor Vibes', icon: '💃' },
  { id: 'games', label: 'Pub G', icon: '🎮' },
  { id: 'sports', label: 'Sports Lover', icon: '🏀' },
];

const allBranches = [
  "Computer Science and Engineering (CSE)",
  "Information Technology (IT)",
  "Artificial Intelligence and Machine Learning (AIML)",
  "Data Science (DS)",
  "Cyber Security",
  "Electronics and Communication Engineering (ECE)",
  "Electrical and Electronics Engineering (EEE)",
  "Mechanical Engineering (ME)",
  "Civil Engineering (CE)",
  "Chemical Engineering",
  "Metallurgical Engineering",
  "Instrumentation Engineering",
  "Aeronautical Engineering",
  "Mechatronics",
  "Biomedical Engineering",
  "Biotechnology",
  "Mining Engineering",
  "Mathematics and Computing",
  "Engineering Physics",
  "VLSI Design",
  "Embedded Systems",
  "Robotics",
  "Environmental Engineering",
  "B.Sc Computer Science",
  "B.Sc Mathematics",
  "B.Sc Electronics",
  "B.Sc Physics",
  "B.Sc Chemistry",
  "B.Sc Data Science",
  "B.Sc Biotechnology",
  "B.Sc Statistics",
  "B.Sc Psychology",
  "B.Com (General)",
  "B.Com Computers",
  "B.Com Honors",
  "BBA",
  "BBA (Business Analytics)",
  "BA Economics",
  "BA Political Science",
  "BA Psychology",
  "BA Mass Communication",
  "BA English Literature",
  "BA Public Administration",
  "BCA (Bachelor of Computer Applications)",
  "B.S.W (Social Work)"
];

const DEFAULT_PROFILE = 'https://assets.grok.com/users/8c354dfe-946c-4a32-b2de-5cb3a8ab9776/generated/h4epnwdFODX6hW0L/image.jpg';

// Skeleton Card Component
const SkeletonCard = ({ viewMode }) => {
  const theme = useColorScheme() === "dark" ? darkTheme : lightTheme;
  const windowWidth = Dimensions.get('window').width;

  if (viewMode === "grid") {
    return (
      <View
        style={{
          width: (windowWidth / 2) - 24,
          height: 220,
          marginBottom: 20,
          backgroundColor: theme.surface,
          borderRadius: 20,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.05)',
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: 20, paddingHorizontal: 12, paddingBottom: 16, flex: 1 }}>
          <View style={{
            width: scaleSize(64),
            height: scaleSize(64),
            borderRadius: scaleSize(32),
            backgroundColor: theme.secondary,
            marginBottom: 12,
          }} />
          <View style={{ alignItems: 'center', flex: 1, justifyContent: 'center', width: '100%' }}>
            <View style={{ width: '80%', height: 16, backgroundColor: theme.secondary, borderRadius: 4, marginBottom: 6 }} />
            <View style={{ width: '60%', height: 12, backgroundColor: theme.secondary, borderRadius: 4, marginBottom: 16 }} />
          </View>
          <View style={{ width: '85%', height: 40, backgroundColor: theme.secondary, borderRadius: 20 }} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
        backgroundColor: theme.surface,
        marginHorizontal: 12,
        marginBottom: 8,
        borderRadius: 16,
      }}
    >
      <View style={{
        width: scaleSize(56),
        height: scaleSize(56),
        borderRadius: scaleSize(28),
        backgroundColor: theme.secondary,
        marginRight: 16,
      }} />
      <View style={{ flex: 1 }}>
        <View style={{ width: '60%', height: 16, backgroundColor: theme.secondary, borderRadius: 4, marginBottom: 4 }} />
        <View style={{ width: '40%', height: 12, backgroundColor: theme.secondary, borderRadius: 4 }} />
      </View>
      <View style={{ width: 80, height: 36, backgroundColor: theme.secondary, borderRadius: 20 }} />
    </View>
  );
};

export default function Connect() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? darkTheme : lightTheme;
  const router = useRouter();
  const { user: currentUser, getAllUsers } = useAuthStore();
  const { addNewChat, markChatAsRead } = useChatStore();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [totalConnections, setTotalConnections] = useState(0);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(colorScheme === "dark");
  const [isFilterModalVisible, setFilterModalVisible] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalVisible, setProfileModalVisible] = useState(false);
  const windowWidth = Dimensions.get('window').width;
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

  // Universal safe navigation
  const { safeNavigate, safeBack } = useSafeNavigation({
    modals: [
      () => isProfileModalVisible && setProfileModalVisible(false),
      () => isFilterModalVisible && setFilterModalVisible(false),
    ],
    onCleanup: () => {}
  });

  useEffect(() => {
    if (currentUser?.id) {
      loadRecommendations();
    }
  }, [currentUser?.id]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = (
        user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        searchQuery === ''
      );
      const matchesBranch = !selectedBranch || user.branch === selectedBranch;
      const matchesInterests =
        selectedInterests.length === 0 ||
        selectedInterests.every((interest) =>
          Array.isArray(user.interests)
            ? user.interests.map(i => i.toLowerCase()).includes(interest.toLowerCase())
            : (user.interests || '').toLowerCase().includes(interest.toLowerCase())
        );
      return matchesSearch && matchesBranch && matchesInterests;
    });
  }, [users, searchQuery, selectedBranch, selectedInterests]);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      console.log('🔍 Loading user recommendations...');

      if (!currentUser?.id) {
        console.log('❌ No current user found');
        return;
      }

      // Try to get users from useAuthStore first
      let allUsers = [];
      try {
        allUsers = await getAllUsers();
        console.log(`✅ Loaded ${allUsers?.length || 0} users from auth store`);
      } catch (error) {
        console.log('❌ Failed to get users from auth store, falling back to Supabase');
      }

      // If auth store doesn't have users, fall back to Supabase
      if (!allUsers || allUsers.length === 0) {
        const { data: supabaseUsers, error } = await supabase
          .from('users')
          .select('*')
          .neq('id', currentUser.id);
        
        if (error) throw error;
        allUsers = supabaseUsers || [];
        console.log(`✅ Loaded ${allUsers.length} users from Supabase fallback`);
      }

      const usersExceptCurrent = allUsers.filter(user => user.id !== currentUser.id);
      console.log(`✅ Filtered to ${usersExceptCurrent.length} users (excluding current user)`);

      const filteredUsers = usersExceptCurrent.filter(user => {
        return (
          (user.full_name || user.fullName) &&
          (user.college || true) &&
          (Array.isArray(user.interests) ? user.interests.length > 0 : !!user.interests || true) &&
          (user.bio || user.about || true)
        );
      });

      console.log(`✅ Filtered to ${filteredUsers.length} users with complete profiles`);
      setUsers(filteredUsers);
      setTotalConnections(filteredUsers.length);
    } catch (error) {
      console.error('❌ Error loading recommendations:', error);
      networkErrorHandler.showErrorToUser(error);
    } finally {
      setLoading(false);
    }
  };

  const handleChatNavigation = async (user) => {
    try {
      setLoading(true);
      if (!user?.userId && !user?.id) {
        Alert.alert('Error', 'Invalid recipient');
        return;
      }

      const recipientId = user.userId || user.id;
      if (!currentUser?.id) {
        Alert.alert('Error', 'You must be logged in to start a chat');
        return;
      }

      // const { collection, query, where, getDocs, addDoc, serverTimestamp } = await import('firebase/firestore');
      // const { db } = await import('../../../config/firebaseConfig');

      const chatsRef = collection(db, 'chats');
      const q = query(
        chatsRef,
        where('participants', 'array-contains', currentUser.id)
      );
      const snapshot = await getDocs(q);

      const existingChat = snapshot.docs.find(doc =>
        doc.data().participants.includes(recipientId)
      );

      let chatId;
      if (existingChat) {
        chatId = existingChat.id;
        // Mark as read in chat store
        markChatAsRead(chatId);
      } else {
        const newChatData = {
          participants: [currentUser.id, recipientId],
          createdAt: serverTimestamp(),
          lastMessageTime: serverTimestamp(),
          lastMessage: null,
          lastSender: null,
          type: 'direct',
          unreadCount: 0
        };

        const newChatRef = await addDoc(chatsRef, newChatData);
        chatId = newChatRef.id;

        // Add to chat store for immediate UI update
        addNewChat({
          id: chatId,
          ...newChatData,
          recipient: {
            id: recipientId,
            fullName: user.full_name || user.fullName,
            username: user.username,
            profileImage: user.profile_image || user.profileImage || DEFAULT_PROFILE,
            college: user.college,
            branch: user.branch,
          },
          recipientId: recipientId,
        });
      }

      router.push({
        pathname: '/(root)/[chatRoom]',
        params: { chatId, recipientId }
      });
      setSearchQuery('');
    } catch (error) {
      console.error('❌ Chat navigation error:', error);
      networkErrorHandler.showErrorToUser(error);
    } finally {
      setLoading(false);
    }
  };

  // Profile Modal
  const ProfileModal = ({ user, visible, onClose }) => (
    <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
      <View style={{
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.75)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
      }}>
        <View style={{
          backgroundColor: theme.surface,
          width: "90%",
          maxWidth: 360,
          borderRadius: 16,
          overflow: "hidden",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 6,
        }}>
          <View style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingHorizontal: 18,
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: theme.border
          }}>
            <Text style={{
              fontSize: 18,
              fontFamily: Fonts.GeneralSans.Bold,
              color: theme.text,
              letterSpacing: 0.3,
            }}>Profile Details</Text>
            <TouchableOpacity
              onPress={onClose}
              style={{
                padding: 6,
                borderRadius: 20,
                backgroundColor: `${theme.primary}10`,
              }}
            >
              <Ionicons name="close" size={22} color={theme.primary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
            <View style={{ padding: 20, gap: 22, alignItems: "center" }}>
              <View style={{ alignItems: "center", gap: 16 }}>
                <View style={{
                  width: scaleSize(90),
                  height: scaleSize(90),
                  borderRadius: scaleSize(45),
                  backgroundColor: theme.surface,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderWidth: 3,
                  borderColor: theme.primary,
                }}>
                  <Text style={{
                    color: theme.text,
                    fontSize: scaleSize(32),
                    fontFamily: Fonts.GeneralSans.Bold,
                    letterSpacing: -0.3,
                  }}>
                    {user?.profile_initials || user?.full_name?.charAt(0) || user?.fullName?.charAt(0) || 'U'}
                  </Text>
                </View>
                <View style={{ alignItems: "center", gap: 4 }}>
                  <Text style={{
                    fontSize: scaleSize(20),
                    fontFamily: Fonts.GeneralSans.Bold,
                    color: theme.text,
                    letterSpacing: 0.4,
                  }}>
                    {user?.fullName || user?.full_name}
                  </Text>
                  {user?.username && (
                    <Text style={{
                      fontSize: scaleSize(14),
                      color: theme.textSecondary,
                      fontFamily: Fonts.GeneralSans.Medium,
                    }}>
                      @{user.username}
                    </Text>
                  )}
                  {user?.branch && (
                    <Text style={{
                      fontSize: scaleSize(15),
                      color: theme.primary,
                      fontFamily: Fonts.GeneralSans.Bold,
                      letterSpacing: 0.2,
                    }}>
                      {user.branch}
                      {user?.passout_year && ` • ${user.passout_year}`}
                    </Text>
                  )}
                  {user?.college && (
                    <Text style={{
                      fontSize: scaleSize(13),
                      color: theme.textSecondary,
                      marginTop: 2,
                      textAlign: 'center'
                    }}>
                      {typeof user.college === 'object' ? user.college.name : user.college}
                    </Text>
                  )}
                </View>
              </View>
              {(user?.about || user?.bio) && (
                <View style={{
                  backgroundColor: `${theme.primary}08`,
                  borderRadius: 12,
                  borderLeftWidth: 3,
                  borderLeftColor: theme.primary,
                  padding: 16,
                  width: "100%",
                  marginTop: 6,
                }}>
                  <Text style={{
                    color: theme.text,
                    fontStyle: "italic",
                    fontSize: scaleSize(14),
                    lineHeight: scaleSize(20),
                    textAlign: "left",
                  }}>
                    "{user?.about || user?.bio}"
                  </Text>
                </View>
              )}
              <View style={{ width: "100%", alignItems: "flex-start", marginTop: 6 }}>
                <Text style={{
                  fontSize: scaleSize(16),
                  fontFamily: Fonts.GeneralSans.Bold,
                  color: theme.text,
                  marginBottom: 12,
                  letterSpacing: 0.3,
                }}>
                  Interests
                </Text>
                <View style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 8,
                }}>
                  {Array.isArray(user?.interests)
                    ? user?.interests.map((interest, index) => (
                        <Text
                          key={index}
                          style={{
                            fontSize: scaleSize(13),
                            color: theme.primary,
                            backgroundColor: `${theme.primary}15`,
                            paddingHorizontal: scaleSize(12),
                            paddingVertical: scaleSize(6),
                            borderRadius: 16,
                            overflow: 'hidden',
                            marginBottom: 4,
                            fontFamily: Fonts.GeneralSans.Medium,
                          }}
                        >
                          {interest}
                        </Text>
                      ))
                    : user?.interests ? (
                        <Text
                          style={{
                            fontSize: scaleSize(13),
                            color: theme.primary,
                            backgroundColor: `${theme.primary}15`,
                            paddingHorizontal: scaleSize(12),
                            paddingVertical: scaleSize(6),
                            borderRadius: 16,
                            overflow: 'hidden',
                            marginBottom: 4,
                            fontFamily: Fonts.GeneralSans.Medium,
                          }}
                        >
                          {user?.interests}
                        </Text>
                      ) : (
                        <Text style={{
                          fontSize: scaleSize(13),
                          color: theme.textSecondary,
                          fontStyle: 'italic'
                        }}>
                          No interests listed
                        </Text>
                      )
                  }
                </View>
              </View>
            </View>
          </ScrollView>
          <TouchableOpacity
            onPress={() => {
              handleChatNavigation(user);
              onClose();
            }}
            style={{
              backgroundColor: theme.primary,
              paddingVertical: scaleSize(14),
              marginHorizontal: scaleSize(20),
              marginBottom: scaleSize(20),
              marginTop: scaleSize(10),
              borderRadius: 12,
              fontFamily: Fonts.GeneralSans.Regular,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              shadowColor: theme.primary,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.3,
              shadowRadius: 5,
              elevation: 3,
            }}
          >
            <MaterialIcons name="message" size={scaleSize(18)} color={theme.background} />
            <Text style={{
              color: theme.background,
              fontSize: scaleSize(16),
              fontFamily: Fonts.GeneralSans.Medium,
              letterSpacing: 0.3,
            }}>
              Message
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Filter Modal
  const FilterModal = ({ visible, onClose }) => (
    <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
        <View style={{
          backgroundColor: theme.surface,
          borderTopLeftRadius: scaleSize(24),
          borderTopRightRadius: scaleSize(24),
          padding: scaleSize(24),
          paddingBottom: scaleSize(36),
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.18,
          shadowRadius: 12,
          elevation: 12,
        }}>
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <View style={{ width: scaleSize(40), height: scaleSize(5), borderRadius: scaleSize(3), backgroundColor: theme.textSecondary, opacity: 0.3 }} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <Text style={{ fontSize: scaleSize(20), fontFamily: Fonts.GeneralSans.Bold, color: theme.text }}>Filters</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={scaleSize(22)} color={theme.text} />
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: scaleSize(16), color: theme.text, marginBottom: 10 }}>Branch</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {allBranches.map((branch) => (
                <TouchableOpacity
                  key={branch}
                  onPress={() => setSelectedBranch(selectedBranch === branch ? "" : branch)}
                  style={{
                    paddingHorizontal: scaleSize(14),
                    paddingVertical: scaleSize(6),
                    borderRadius: 16,
                    backgroundColor: selectedBranch === branch ? theme.primary : theme.background,
                  }}
                >
                  <Text style={{
                    color: selectedBranch === branch ? theme.background : theme.text,
                    fontSize: scaleSize(13),
                    fontFamily: Fonts.GeneralSans.Medium,
                  }}>
                    {branch}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <Text style={{ fontSize: scaleSize(16), color: theme.text, marginBottom: 10 }}>Interests</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
            {interests.map((interest) => (
              <TouchableOpacity
                key={interest.id}
                onPress={() => {
                  setSelectedInterests((prev) =>
                    prev.includes(interest.id) ? prev.filter((i) => i !== interest.id) : [...prev, interest.id]
                  );
                }}
                style={{
                  paddingHorizontal: scaleSize(14),
                  paddingVertical: scaleSize(6),
                  borderRadius: 16,
                  backgroundColor: selectedInterests.includes(interest.id) ? theme.primary : theme.background,
                }}
              >
                <Text style={{
                  color: selectedInterests.includes(interest.id) ? theme.background : theme.text,
                  fontSize: scaleSize(13),
                  fontFamily: Fonts.GeneralSans.Medium,
                }}>
                  {interest.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={() => {
              setSelectedBranch("");
              setSelectedInterests([]);
            }}
            style={{
              backgroundColor: theme.background,
              borderRadius: 8,
              paddingVertical: scaleSize(12),
              marginTop: scaleSize(10),
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: theme.text, fontSize: scaleSize(15), fontFamily: Fonts.GeneralSans.Medium }}>Reset Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Modern Grid Card Design
  const renderGridItem = (user) => (
    <TouchableOpacity
      key={user.id}
      onPress={() => {
        setSelectedUser(user);
        setProfileModalVisible(true);
      }}
      style={{
        width: (windowWidth / 2) - 24,
        height: 220,
        marginBottom: 20,
        backgroundColor: theme.surface,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: theme.cardShadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 12,
        elevation: 6,
        borderWidth: 1,
        borderColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
      }}
    >
      <View style={{
        alignItems: 'center',
        paddingTop: 20,
        paddingHorizontal: 12,
        paddingBottom: 16,
        flex: 1,
        justifyContent: 'space-between',
      }}>
        <View style={{
          width: scaleSize(64),
          height: scaleSize(64),
          borderRadius: scaleSize(32),
          backgroundColor: theme.surface,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.1)',
        }}>
          <Text style={{
            color: theme.text,
            fontSize: scaleSize(24),
            fontFamily: Fonts.GeneralSans.Bold,
            letterSpacing: -0.3,
          }}>
            {user.profile_initials || user.full_name?.charAt(0) || user.fullName?.charAt(0) || 'U'}
          </Text>
        </View>
        <View style={{ alignItems: 'center', flex: 1, justifyContent: 'center', width: '100%' }}>
          <Text
            style={{
              fontSize: scaleSize(16),
              fontFamily: Fonts.GeneralSans.Bold,
              color: theme.text,
              textAlign: 'center',
              letterSpacing: 0.3,
              marginBottom: 6,
              width: '100%',
            }}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {user.fullName || user.full_name}
          </Text>
          {user.college && (
            <Text style={{
              fontSize: scaleSize(13),
              color: theme.textSecondary,
              marginBottom: 16,
              textAlign: 'center',
              width: '100%',
              fontFamily: Fonts.GeneralSans.Regular
            }} numberOfLines={1} ellipsizeMode="tail">
              {typeof user.college === 'object' ? user.college.name : user.college}
            </Text>
          )}
        </View>
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            borderRadius: 20,
            shadowColor: theme.primary,
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.3,
            shadowRadius: 6,
            elevation: 4,
            width: '85%',
          }}
        >
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              handleChatNavigation(user);
            }}
            style={{
              paddingVertical: 10,
              paddingHorizontal: 20,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: 'row',
              gap: 6,
            }}
          >
            <MaterialIcons name="message" size={scaleSize(14)} color="white" />
            <Text style={{
              color: "white",
              fontSize: scaleSize(14),
              fontFamily: Fonts.GeneralSans.Regular,
              letterSpacing: 0.3,
            }}>
              Message
            </Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );

  const renderListItem = (user) => (
    <TouchableOpacity
      key={user.id}
      onPress={() => {
        setSelectedUser(user);
        setProfileModalVisible(true);
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
        backgroundColor: theme.surface,
        marginHorizontal: 12,
        marginBottom: 8,
        borderRadius: 16,
        shadowColor: theme.cardShadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      <View style={{
        width: scaleSize(56),
        height: scaleSize(56),
        borderRadius: scaleSize(28),
        backgroundColor: theme.surface,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        marginRight: 16,
      }}>
        <Text style={{
          color: theme.text,
          fontSize: scaleSize(20),
          fontFamily: Fonts.GeneralSans.Regular,
          letterSpacing: -0.3,
        }}>
          {user.profile_initials || user.full_name?.charAt(0) || user.fullName?.charAt(0) || 'U'}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{
          fontSize: scaleSize(16),
          fontFamily: Fonts.GeneralSans.Semibold,
          color: '#FFFFFF',
          marginBottom: 2
        }}>
          {user.fullName || user.full_name}
        </Text>
        {user.college && (
          <Text style={{
            fontSize: scaleSize(13),
            color: theme.textSecondary,
            marginBottom: 2,
            fontFamily: Fonts.GeneralSans.Regular
          }}>
            {typeof user.college === 'object' ? user.college.name : user.college}
          </Text>
        )}
      </View>
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          borderRadius: 20,
          shadowColor: theme.primary,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            handleChatNavigation(user);
          }}
          style={{
            paddingVertical: 10,
            paddingHorizontal: 20,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{
            color: "white",
            fontSize: scaleSize(14),
            fontFamily: Fonts.GeneralSans.Regular
          }}>Message</Text>
        </TouchableOpacity>
      </LinearGradient>
    </TouchableOpacity>
  );

  // Add refresh functionality
  const handleRefresh = useCallback(() => {
    setLoading(true);
    loadRecommendations();
  }, [currentUser?.id]);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };
  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      <View style={{ flex: 1 }}>
        <LinearGradient
          colors={['#0a0a0a', '#1a1a2e', '#16213e', '#0f0f23']}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />
        <LinearGradient
          colors={['rgba(139, 69, 197, 0.15)', 'transparent', 'rgba(67, 56, 202, 0.2)']}
          style={{
            position: 'absolute',
            top: -100,
            left: -50,
            width: screenWidth * 1.5,
            height: screenHeight * 0.7,
            borderRadius: screenWidth,
            transform: [{ rotate: '12deg' }],
          }}
        />
        <LinearGradient
          colors={['transparent', 'rgba(124, 58, 237, 0.12)', 'rgba(168, 85, 247, 0.08)']}
          style={{
            position: 'absolute',
            top: screenHeight * 0.3,
            right: -80,
            width: screenWidth * 1.3,
            height: screenHeight * 0.6,
            borderRadius: screenWidth,
            transform: [{ rotate: '-18deg' }],
          }}
        />
        <LinearGradient
          colors={['rgba(99, 102, 241, 0.1)', 'transparent', 'rgba(147, 51, 234, 0.15)']}
          style={{
            position: 'absolute',
            bottom: -120,
            left: -60,
            width: screenWidth * 1.4,
            height: screenHeight * 0.5,
            borderRadius: screenWidth,
            transform: [{ rotate: '25deg' }],
          }}
        />
        <LinearGradient
          colors={['transparent', 'rgba(79, 70, 229, 0.06)', 'transparent']}
          style={{
            position: 'absolute',
            top: screenHeight * 0.15,
            left: 0,
            right: 0,
            height: screenHeight * 0.3,
          }}
        />
        <BlurView
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10,
          }}
          intensity={40}
          tint="dark"
        />
        <SafeAreaView style={{ flex: 1, marginBottom: 30, zIndex: 20 }}>
          <StatusBar backgroundColor="#000000" barStyle="light-content" />
          <View
            style={{
              backgroundColor: theme.surface,
              paddingHorizontal: 20,
              paddingVertical: 20,
              borderBottomWidth: 1,
                            borderBottomColor: theme.border,
              zIndex: 30,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <Text style={{ fontSize: scaleSize(24), fontFamily: Fonts.GeneralSans.Bold, color: theme.text }}>
                Connect
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <TouchableOpacity
                  onPress={() => setFilterModalVisible(true)}
                  style={{
                    padding: 8,
                    borderRadius: 12,
                    backgroundColor: `${theme.primary}15`,
                  }}
                >
                  <Ionicons name="filter" size={scaleSize(20)} color={theme.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
                  style={{
                    padding: 8,
                    borderRadius: 12,
                    backgroundColor: `${theme.primary}15`,
                  }}
                >
                  <Ionicons
                    name={viewMode === "grid" ? "list" : "grid"}
                    size={scaleSize(20)}
                    color={theme.primary}
                  />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.background,
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: theme.border,
            }}>
              <Ionicons name="search" size={scaleSize(20)} color={theme.textSecondary} />
              <TextInput
                placeholder="Search connections..."
                placeholderTextColor={theme.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={{
                  flex: 1,
                  marginLeft: 12,
                  color: theme.text,
                  fontSize: scaleSize(16),
                  fontFamily: Fonts.GeneralSans.Regular,
                }}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery("")}>
                  <Ionicons name="close-circle" size={scaleSize(20)} color={theme.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 12 }}>
            <Text style={{ fontSize: scaleSize(14), color: theme.textSecondary, fontFamily: Fonts.GeneralSans.Medium }}>
              {filteredUsers.length} {filteredUsers.length === 1 ? 'connection' : 'connections'} found
            </Text>
            {(selectedBranch || selectedInterests.length > 0) && (
              <TouchableOpacity
                onPress={() => {
                  setSelectedBranch("");
                  setSelectedInterests([]);
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Text style={{ fontSize: scaleSize(14), color: theme.primary, fontFamily: Fonts.GeneralSans.Medium }}>
                  Clear filters
                </Text>
                <Ionicons name="close" size={scaleSize(16)} color={theme.primary} />
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 16,
              }}
              refreshControl={
                <RefreshControl refreshing={loading} onRefresh={handleRefresh} tintColor={theme.primary} />
              }
            >
              {viewMode === "grid" ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <SkeletonCard key={item} viewMode="grid" />
                  ))}
                </View>
              ) : (
                <View>
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <SkeletonCard key={item} viewMode="list" />
                  ))}
                </View>
              )}
            </ScrollView>
          ) : filteredUsers.length === 0 ? (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 20 }}>
              <Ionicons name="people-outline" size={scaleSize(64)} color={theme.textSecondary} />
              <Text style={{
                fontSize: scaleSize(18),
                color: theme.text,
                fontFamily: Fonts.GeneralSans.Medium,
                marginTop: 16,
                textAlign: "center"
              }}>
                No connections found
              </Text>
              <Text style={{
                fontSize: scaleSize(14),
                color: theme.textSecondary,
                fontFamily: Fonts.GeneralSans.Regular,
                marginTop: 8,
                textAlign: "center"
              }}>
                {searchQuery || selectedBranch || selectedInterests.length > 0
                  ? "Try adjusting your search or filters"
                  : "Check back later for new connections"}
              </Text>
              <TouchableOpacity
                onPress={handleRefresh}
                style={{
                  marginTop: 20,
                  paddingHorizontal: 20,
                  paddingVertical: 12,
                  backgroundColor: theme.primary,
                  borderRadius: 12,
                }}
              >
                <Text style={{
                  color: theme.background,
                  fontSize: scaleSize(16),
                  fontFamily: Fonts.GeneralSans.Medium,
                }}>
                  Refresh
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: 100,
              }}
              refreshControl={
                <RefreshControl refreshing={loading} onRefresh={handleRefresh} tintColor={theme.primary} />
              }
              showsVerticalScrollIndicator={false}
            >
              {viewMode === "grid" ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
                  {filteredUsers.map((user) => renderGridItem(user))}
                </View>
              ) : (
                <View>
                  {filteredUsers.map((user) => renderListItem(user))}
                </View>
              )}
            </ScrollView>
          )}
        </SafeAreaView>

        <FilterModal
          visible={isFilterModalVisible}
          onClose={() => setFilterModalVisible(false)}
        />

        <ProfileModal
          user={selectedUser}
          visible={isProfileModalVisible}
          onClose={() => setProfileModalVisible(false)}
        />
      </View>
    </ThemeContext.Provider>
  );
}