import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useLocalSearchParams, router } from "expo-router";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  StatusBar,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  PanResponder,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { AES, enc } from "react-native-crypto-js";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Fonts } from "../../constants/Fonts";

dayjs.extend(relativeTime);

import {
  sendMessage,
  deleteMessage,
  getGroupMessages,
} from "../../lib/firebase";
import { supabase } from "../../config/supabaseConfig";
import { useAuthStore } from "../../stores/useAuthStore";
// import { useGroupStore } from '../../stores/useGroupStore';
import networkErrorHandler from "../../utiles/networkErrorHandler";

const { width } = Dimensions.get("window");
const SECRET_KEY = "kliq-secure-messaging-2024";

const COLORS = {
  background: "#000000",
  cardBg: "#111111",
  text: "#FFFFFF",
  textSecondary: "#A1A1AA",
  textMuted: "#6B7280",
  inputBg: "#1A1A1A",
  accent: "#8B5CF6",
  messageOwn: "#232136",
  messageOther: "#111111",
  receiverBubble: "#2D193E",
  success: "#10B981",
  danger: "#E53E3E",
  shadow: "rgba(0, 0, 0, 0.3)",
  border: "#27272A",
  replyBorder: "#8B5CF6",
  replyBg: "rgba(139, 92, 246, 0.08)",
  readTick: "#8B5CF6",
  sentTick: "#A1A1AA",
  headerBg: "#111111",
};

const DEFAULT_PROFILE = require("../../assets/images/Default.webp");

// Modal Components
const RulesModal = ({ visible, onClose }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "rgba(0, 0, 0, 0.8)",
        }}
      >
        <View
          style={{
            backgroundColor: COLORS.cardBg,
            borderRadius: 20,
            padding: 24,
            width: "90%",
            maxWidth: 400,
            maxHeight: "80%",
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <MaterialIcons name="gavel" size={24} color={COLORS.accent} />
            <Text
              style={{
                fontSize: 20,
                fontWeight: "700",
                color: COLORS.text,
                marginLeft: 12,
                fontFamily: Fonts.GeneralSans.Bold,
              }}
            >
              Group Chat Guidelines
            </Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: 300 }}
          >
            <Text
              style={{
                fontSize: 16,
                color: COLORS.textSecondary,
                marginBottom: 16,
                fontFamily: Fonts.GeneralSans.Regular,
                lineHeight: 22,
              }}
            >
              Please follow these guidelines for a better group chat experience:
            </Text>

            <Text
              style={{
                fontSize: 14,
                color: COLORS.text,
                marginBottom: 12,
                fontWeight: "600",
                fontFamily: Fonts.GeneralSans.Medium,
              }}
            >
              🔒 Group Privacy & Security:
            </Text>
            <Text
              style={{
                fontSize: 14,
                fontFamily: Fonts.GeneralSans.Regular,
                color: COLORS.textMuted,
                marginBottom: 16,
                lineHeight: 20,
              }}
            >
              • All group messages are end-to-end encrypted{"\n"}• Don't share
              personal information with unknown members{"\n"}
            </Text>
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            style={{
              paddingVertical: 12,
              paddingHorizontal: 20,
              backgroundColor: COLORS.accent,
              borderRadius: 12,
              alignItems: "center",
              marginTop: 16,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                color: "#FFFFFF",
                fontWeight: "700",
                fontFamily: Fonts.GeneralSans.Medium,
              }}
            >
              Understood
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const DeleteMessageModal = ({ visible, onClose, onDelete, message }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "rgba(0, 0, 0, 0.8)",
        }}
      >
        <View
          style={{
            backgroundColor: COLORS.cardBg,
            borderRadius: 20,
            padding: 24,
            width: "85%",
            maxWidth: 320,
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <MaterialIcons name="delete" size={24} color={COLORS.danger} />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                color: COLORS.text,
                marginLeft: 12,
              }}
            >
              Delete Message
            </Text>
          </View>

          <Text
            style={{
              fontSize: 15,
              color: COLORS.textSecondary,
              marginBottom: 24,
              lineHeight: 22,
            }}
          >
            Are you sure you want to delete this message? This action cannot be
            undone.
          </Text>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              gap: 12,
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 20,
                backgroundColor: COLORS.inputBg,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: COLORS.text,
                  fontWeight: "600",
                }}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onDelete}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 20,
                backgroundColor: COLORS.danger,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: "#FFFFFF",
                  fontWeight: "700",
                }}
              >
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const LeaveGroupModal = ({ visible, onClose, onLeave, groupName }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "rgba(0, 0, 0, 0.8)",
        }}
      >
        <View
          style={{
            backgroundColor: COLORS.cardBg,
            borderRadius: 20,
            padding: 24,
            width: "85%",
            maxWidth: 320,
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <MaterialIcons name="exit-to-app" size={24} color={COLORS.danger} />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                color: COLORS.text,
                marginLeft: 12,
              }}
            >
              Leave Group
            </Text>
          </View>

          <Text
            style={{
              fontSize: 15,
              color: COLORS.textSecondary,
              marginBottom: 24,
              lineHeight: 22,
            }}
          >
            Are you sure you want to leave "{groupName}"? You won't be able to
            see new messages or participate in this group.
          </Text>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              gap: 12,
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 20,
                backgroundColor: COLORS.inputBg,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: COLORS.text,
                  fontWeight: "600",
                }}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onLeave}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 20,
                backgroundColor: COLORS.danger,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: "#FFFFFF",
                  fontWeight: "700",
                }}
              >
                Leave
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const HeaderMenuModal = ({ visible, onClose, onRules, onLeave }) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={{
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
        }}
        onPress={onClose}
        activeOpacity={1}
      >
        <View
          style={{
            position: "absolute",
            top: 120,
            right: 20,
            backgroundColor: COLORS.cardBg,
            borderRadius: 12,
            padding: 8,
            minWidth: 200,
            borderWidth: 1,
            borderColor: COLORS.border,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <TouchableOpacity
            onPress={() => {
              onClose();
              onRules();
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
            }}
          >
            <MaterialIcons
              name="gavel"
              size={20}
              color={COLORS.textSecondary}
            />
            <Text
              style={{
                fontSize: 16,
                color: COLORS.text,
                marginLeft: 12,
                fontWeight: "500",
              }}
            >
              Group Guidelines
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              onClose();
              onLeave();
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 8,
            }}
          >
            <MaterialIcons name="exit-to-app" size={20} color={COLORS.danger} />
            <Text
              style={{
                fontSize: 16,
                color: COLORS.danger,
                marginLeft: 12,
                fontWeight: "500",
              }}
            >
              Leave Group
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const GroupRoomScreen = () => {
  const navigation = useNavigation();
  const { groupId, groupName, groupImage, userGroups } = useLocalSearchParams();
  const { user } = useAuthStore();
  // Group data and messages state
  const groupData = { name: groupName, memberCount: 0 };
  const [groupMessages, setGroupMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(true);

  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showLeaveGroupModal, setShowLeaveGroupModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [isMember, setIsMember] = useState(true);
  const [leaving, setLeaving] = useState(false);

  const isMountedRef = useRef(true);
  const messagesUnsubscribeRef = useRef(null);
  const scrollViewRef = useRef(null);

  const DEFAULT_GROUPS = [
  { id: 'projects', name: 'Higher studies', image: require('../../assets/images/placements.jpeg') },
  { id: 'movies', name: 'Movies', image: require('../../assets/images/CINEMA.jpeg') },
  { id: 'Fest&Events', name: 'Fest&Events', image: require('../../assets/images/Events.jpeg') },
  { id: 'placements', name: 'Placements', image: require('../../assets/images/Placementss.jpeg') },
  { id: 'gaming', name: 'Gaming', image: require('../../assets/images/Gaming.jpeg') },
  { id: 'coding', name: 'Coding', image: require('../../assets/images/alogrithm.jpeg') },
];

  const decryptMessage = useCallback((encryptedText) => {
    try {
      if (!encryptedText) return "";

      // Check if the text is already decrypted (plain text)
      if (
        typeof encryptedText === "string" &&
        !encryptedText.includes("U2FsdGVkX1")
      ) {
        return encryptedText;
      }

      const decryptedBytes = AES.decrypt(encryptedText, SECRET_KEY);
      const decrypted = decryptedBytes.toString(enc.Utf8);

      // If decryption fails or returns empty, return original text
      if (!decrypted || decrypted.trim() === "") {
        console.warn("Decryption returned empty, using original text");
        return encryptedText;
      }

      return decrypted;
    } catch (error) {
      console.warn("Decryption error, using original text:", error.message);
      // Return original text if decryption fails
      return encryptedText;
    }
  }, []);

  const encryptMessage = useCallback((text) => {
    try {
      if (!text) return "";

      // Re-enable encryption with proper error handling
      const encrypted = AES.encrypt(text, SECRET_KEY).toString();
      return encrypted;
    } catch (error) {
      console.error("Encryption error:", error);
      // Return original text if encryption fails
      return text;
    }
  }, []);

  // Check membership status
  useEffect(() => {
    if (!user?.id || !groupId) return;

    try {
      // Check from userGroups parameter first
      if (userGroups && typeof userGroups === "string") {
        const parsedUserGroups = JSON.parse(userGroups);
        const isMemberFromParams = parsedUserGroups.includes(groupId);
        setIsMember(isMemberFromParams);
        return;
      }

      // Fallback to user's groups in auth store
      const userGroupsFromStore = user.groups || [];
      const isMemberFromStore = userGroupsFromStore.includes(groupId);
      setIsMember(isMemberFromStore);
    } catch (err) {
      console.error("Membership check error:", err);
      setIsMember(false);
    }
  }, [user?.id, groupId, userGroups, user?.groups]);

  // Load and subscribe to messages
  const loadMessages = useCallback(() => {
    if (!groupId || !isMember) return;

    console.log("📱 Loading messages for group:", groupId);
    setMessagesLoading(true);

    try {
      // Clean up existing subscription
      if (messagesUnsubscribeRef.current) {
        messagesUnsubscribeRef.current();
        messagesUnsubscribeRef.current = null;
      }

      // Subscribe to real-time messages
      const unsubscribe = getGroupMessages(
        groupId,
        (messages) => {
          console.log("📨 Received messages:", messages.length);
          if (isMountedRef.current) {
            // Process messages (handle both encrypted and plain text)
            const processedMessages = messages.map((message) => ({
              ...message,
              text: message.text || "",
              replyTo: message.replyTo
                ? {
                    ...message.replyTo,
                    text: message.replyTo.text || "",
                  }
                : null,
            }));

            setGroupMessages(processedMessages);
            setMessagesLoading(false);

            // Scroll to bottom when new messages arrive
            setTimeout(() => {
              if (scrollViewRef.current) {
                scrollViewRef.current.scrollToEnd({ animated: true });
              }
            }, 100);
          }
        },
        (error) => {
          console.error("❌ Error loading messages:", error);
          if (isMountedRef.current) {
            setMessagesLoading(false);
            setError("Failed to load messages");
          }
        }
      );

      messagesUnsubscribeRef.current = unsubscribe;
    } catch (error) {
      console.error("❌ Error setting up message subscription:", error);
      setMessagesLoading(false);
      setError("Failed to connect to messages");
    }
  }, [groupId, isMember, decryptMessage]);

  // Subscribe to real-time messages when component mounts
  useFocusEffect(
    useCallback(() => {
      if (!groupId || !isMember) return;

      isMountedRef.current = true;
      console.log("📱 GroupRoom focused for group:", groupId);

      // Load messages
      loadMessages();

      return () => {
        isMountedRef.current = false;
        console.log("📱 GroupRoom unfocused for group:", groupId);

        // Clean up message subscription
        if (messagesUnsubscribeRef.current) {
          messagesUnsubscribeRef.current();
          messagesUnsubscribeRef.current = null;
        }
      };
    }, [groupId, isMember, loadMessages])
  );

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !user?.id || !isMember || sending) return;

    setSending(true);
    try {
      const messageData = {
        text: encryptMessage(newMessage),
        senderId: user.id,
        senderName: user.displayName || user.full_name || "Anonymous",
        timestamp: Date.now(),
        replyTo: replyingTo
          ? {
              id: replyingTo.id,
              senderName: replyingTo.senderName,
              text: encryptMessage(replyingTo.text || ""),
            }
          : null,
      };

      await sendMessage(groupId, messageData);

      // Message sent successfully
      console.log("✅ Message sent to group:", groupId);

      // Optimistically add message to local state for immediate display
      const optimisticMessage = {
        id: `temp-${Date.now()}`,
        text: newMessage,
        senderId: user.id,
        senderName: user.displayName || user.full_name || "Anonymous",
        timestamp: Date.now(),
        replyTo: replyingTo
          ? {
              id: replyingTo.id,
              senderName: replyingTo.senderName,
              text: replyingTo.text,
            }
          : null,
      };

      // Add to current messages for immediate display
      setGroupMessages((prevMessages) => [...prevMessages, optimisticMessage]);

      // Scroll to bottom after sending message
      setTimeout(() => {
        if (scrollViewRef.current) {
          scrollViewRef.current.scrollToEnd({ animated: true });
        }
      }, 100);

      setNewMessage("");
      setReplyingTo(null);
    } catch (error) {
      networkErrorHandler.showErrorToUser(error);
      Alert.alert("Error", "Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const getGroupImage = () => {
    if (groupData?.image) return groupData.image;
    
    // Find matching group in DEFAULT_GROUPS by name
    const matchedGroup = DEFAULT_GROUPS.find(
      group => group.name.toLowerCase() === groupData?.name?.toLowerCase()
    );
    
    if (matchedGroup) return matchedGroup.image;
    
    // Return default image if no match found
    return require('../../assets/images/placements.jpeg');
  };

  const handleDeleteMessage = async () => {
    if (!messageToDelete) return;

    try {
      await deleteMessage(groupId, messageToDelete.id);
      setShowDeleteModal(false);
      setMessageToDelete(null);
      Alert.alert(
        "Message Deleted",
        "The message has been deleted successfully."
      );
    } catch (error) {
      networkErrorHandler.showErrorToUser(error);
      Alert.alert("Error", "Failed to delete message");
    }
  };

  const handleLeaveGroup = async () => {
    if (!user?.id || !groupId) return;

    setLeaving(true);
    try {
      // Update user groups in Supabase directly
      const currentGroups = user.groups || [];
      const updatedGroups = currentGroups.filter((id) => id !== groupId);

      const { error } = await supabase
        .from("users")
        .update({ groups: updatedGroups })
        .eq("id", user.id);

      if (error) throw error;

      // Update auth store
      const { updateUserDetails } = useAuthStore.getState();
      await updateUserDetails({ groups: updatedGroups });

      setIsMember(false);

      Alert.alert("Left Group", "You have successfully left the group.", [
        {
          text: "OK",
          onPress: () => {
            router.back();
          },
        },
      ]);
    } catch (error) {
      networkErrorHandler.showErrorToUser(error);
      Alert.alert("Error", "Failed to leave group. Please try again.");
    } finally {
      setLeaving(false);
      setShowLeaveGroupModal(false);
    }
  };

  const handleMessageLongPress = (message) => {
    if (message.senderId === user?.id) {
      setMessageToDelete(message);
      setShowDeleteModal(true);
    }
  };

  const handleMessagePress = (message) => {
    setReplyingTo(message);
  };

  // Custom message renderer for the optimized list
const renderMessage = useCallback(
  (message, index) => {
    const isCurrentUser = message.senderId === user?.id;
    const messageText = decryptMessage(message.text || "");
    
    return (
      <View
        key={message.id}
        style={{
          marginVertical: 4,
          marginHorizontal: 12,
          alignItems: isCurrentUser ? "flex-end" : "flex-start",
        }}
      >
        {/* Message Bubble */}
        <TouchableOpacity
          onLongPress={() => handleMessageLongPress(message)}
          onPress={() => handleMessagePress(message)}
          style={{
            backgroundColor: isCurrentUser ? "#8B5CF6" : "#2D193E", // Solid colors like WhatsApp
            borderRadius: 16,
            paddingHorizontal: 12,
            paddingVertical: 8,
            maxWidth: "80%",
            marginBottom: 2, // Small space between bubble and timestamp
          }}
        >
          {/* Sender name for other users */}
          {!isCurrentUser && (
            <Text
              style={{
                fontSize: 12,
                color: "#D8B4FE", // Lighter accent color for sender name
                fontFamily: Fonts.GeneralSans.Medium,
                marginBottom: 4,
              }}
            >
              {message.senderName}
            </Text>
          )}
          
          {/* Reply indicator if present */}
          {message.replyTo && (
            <View
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                borderLeftWidth: 3,
                borderLeftColor: "#D8B4FE",
                paddingLeft: 8,
                paddingVertical: 4,
                marginBottom: 6,
                borderRadius: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  color: "#D8B4FE",
                  fontFamily: Fonts.GeneralSans.Medium,
                }}
              >
                {message.replyTo.senderName}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: "rgba(255, 255, 255, 0.7)",
                  fontFamily: Fonts.GeneralSans.Regular,
                }}
                numberOfLines={2}
              >
                {decryptMessage(message.replyTo.text || "")}
              </Text>
            </View>
          )}
          
          {/* Message text */}
          <Text
            style={{
              fontSize: 15,
              color: "#FFFFFF",
              fontFamily: Fonts.GeneralSans.Regular,
              lineHeight: 20,
            }}
          >
            {messageText}
          </Text>
        </TouchableOpacity>

        {/* Timestamp below each message */}
        <Text
          style={{
            fontSize: 10,
            color: COLORS.textMuted,
            fontFamily: Fonts.GeneralSans.Regular,
            alignSelf: isCurrentUser ? "flex-end" : "flex-start",
            marginHorizontal: 8,
            marginTop: 2,
          }}
        >
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}
        </Text>
      </View>
    );
  },
  [user?.id, decryptMessage, handleMessagePress, handleMessageLongPress]
);

  if (!isMember) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <MaterialIcons name="block" size={64} color={COLORS.textMuted} />
          <Text
            style={{
              fontSize: 18,
              color: COLORS.text,
              fontFamily: Fonts.GeneralSans.Bold,
              marginTop: 16,
              textAlign: "center",
            }}
          >
            Access Denied
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: COLORS.textMuted,
              fontFamily: Fonts.GeneralSans.Regular,
              marginTop: 8,
              textAlign: "center",
              lineHeight: 20,
            }}
          >
            You are not a member of this group. Please join the group to
            participate in the conversation.
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              marginTop: 24,
              paddingVertical: 12,
              paddingHorizontal: 24,
              backgroundColor: COLORS.accent,
              borderRadius: 12,
            }}
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontFamily: Fonts.GeneralSans.Medium,
                fontSize: 16,
              }}
            >
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <SafeAreaView style={{ backgroundColor: COLORS.headerBg }} />
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View
        style={{
          backgroundColor: COLORS.headerBg,
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginRight: 16 }}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
         <View
  style={{
    width: 40,
    height: 40,
    borderRadius: 20, // Half of width/height for perfect circle
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    overflow: "hidden", // This is crucial to clip the image to rounded corners
  }}
>
  <Image
    source={getGroupImage()}
    style={{
      width: '100%',
      height: '100%',
      borderRadius: 20, // Also set borderRadius on image for consistency
    }}
    resizeMode="cover"
  />
</View>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 18,
                color: COLORS.text,
                fontFamily: Fonts.GeneralSans.Bold,
              }}
              numberOfLines={1}
            >
              {groupData?.name || groupName}
            </Text>
            {/* <Text
              style={{
                fontSize: 12,
                color: COLORS.textSecondary,
                fontFamily: Fonts.GeneralSans.Regular,
              }}
            >
              {groupData?.memberCount || 0} members
            </Text> */}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setShowHeaderMenu(true)}
          style={{ padding: 8 }}
        >
          <MaterialIcons name="more-vert" size={24} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Messages List */}
      {messagesLoading ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator color={COLORS.accent} size="large" />
          <Text
            style={{
              color: COLORS.textMuted,
              marginTop: 16,
              fontFamily: Fonts.GeneralSans.Regular,
            }}
          >
            Loading messages...
          </Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingVertical: 8 }}
          showsVerticalScrollIndicator={false}
        >
          {groupMessages.length === 0 ? (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
                paddingVertical: 60,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: COLORS.textMuted,
                  fontFamily: Fonts.GeneralSans.Medium,
                  textAlign: "center",
                }}
              >
                No messages yet
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: COLORS.textMuted,
                  fontFamily: Fonts.GeneralSans.Regular,
                  textAlign: "center",
                  marginTop: 8,
                }}
              >
                Start the conversation!
              </Text>
            </View>
          ) : (
            groupMessages.map((message, index) => renderMessage(message, index))
          )}
        </ScrollView>
      )}

      {/* Reply indicator above input */}
      {replyingTo && (
        <View
          style={{
            backgroundColor: COLORS.replyBg,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: COLORS.border,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 12,
                color: COLORS.accent,
                fontFamily: Fonts.GeneralSans.Medium,
              }}
            >
              Replying to {replyingTo.senderName}
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: COLORS.textMuted,
                fontFamily: Fonts.GeneralSans.Regular,
              }}
              numberOfLines={1}
            >
              {decryptMessage(replyingTo.text || "")}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setReplyingTo(null)}
            style={{ padding: 4 }}
          >
            <Ionicons name="close" size={20} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      )}

      {/* Input Area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <View
          style={{
            backgroundColor: COLORS.headerBg,
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "flex-end",
            borderTopWidth: 1,
            borderTopColor: COLORS.border,
          }}
        >
          <TextInput
            style={{
              flex: 1,
              backgroundColor: COLORS.inputBg,
              borderRadius: 20,
              paddingHorizontal: 16,
              paddingVertical: 12,
              color: COLORS.text,
              fontFamily: Fonts.GeneralSans.Regular,
              fontSize: 16,
              maxHeight: 100,
              marginRight: 12,
            }}
            placeholder="Type a message..."
            placeholderTextColor={COLORS.textMuted}
            value={newMessage}
            onChangeText={setNewMessage}
            multiline
            textAlignVertical="center"
          />

          <TouchableOpacity
            onPress={handleSendMessage}
            disabled={!newMessage.trim() || sending}
            style={{
              backgroundColor: newMessage.trim()
                ? COLORS.accent
                : COLORS.textMuted,
              borderRadius: 20,
              width: 40,
              height: 40,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={20} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Modals */}
      <RulesModal
        visible={showRulesModal}
        onClose={() => setShowRulesModal(false)}
      />

      <DeleteMessageModal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDelete={handleDeleteMessage}
        message={messageToDelete}
      />

      <LeaveGroupModal
        visible={showLeaveGroupModal}
        onClose={() => setShowLeaveGroupModal(false)}
        onLeave={handleLeaveGroup}
        groupName={groupData?.name || groupName}
      />

      <HeaderMenuModal
        visible={showHeaderMenu}
        onClose={() => setShowHeaderMenu(false)}
        onRules={() => setShowRulesModal(true)}
        onLeave={() => setShowLeaveGroupModal(true)}
      />
    </View>
  );
};

export default GroupRoomScreen;