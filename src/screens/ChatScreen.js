/**
 * ChatScreen — 1-on-1 real-time chat.
 *
 * Subscribes to messages for the given chatId. Each message shows
 * the sender's avatar (other side only) and a bubble. The current
 * user's messages are right-aligned with the brand gradient.
 */
import React, {useState, useEffect, useCallback, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Avatar from '@components/Avatar';
import {useRoute, useNavigation} from '@react-navigation/native';
import {useAuth} from '@contexts/AuthContext';
import {subscribeToMessages, sendMessage} from '@api/messages';
import {colors, typography, spacing, radii} from '@theme/index';
import {timeAgo} from '@utils/time';

export default function ChatScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const {user: currentUser, profile} = useAuth();
  const {
    otherUserId,
    otherUserName,
    otherUserPhotoURL,
    chatId,
  } = route.params || {};

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);

  useEffect(() => {
    if (!chatId) {
      return;
    }
    const unsub = subscribeToMessages(
      chatId,
      list => {
        setMessages(list);
      },
      err => {
        // eslint-disable-next-line no-console
        console.warn('Failed to subscribe to messages:', err);
      },
    );
    return unsub;
  }, [chatId]);

  const handleSend = useCallback(async () => {
    if (!draft.trim() || !currentUser || !chatId) {
      return;
    }
    setSending(true);
    try {
      await sendMessage({
        chatId,
        participantIds: [currentUser.uid, otherUserId],
        participants: {
          [currentUser.uid]: {
            displayName: profile?.displayName || currentUser.displayName,
            photoURL: profile?.photoURL || currentUser.photoURL,
          },
          [otherUserId]: {
            displayName: otherUserName,
            photoURL: otherUserPhotoURL,
          },
        },
        senderId: currentUser.uid,
        senderName: profile?.displayName || currentUser.displayName,
        senderPhotoURL: profile?.photoURL || currentUser.photoURL,
        text: draft.trim(),
      });
      setDraft('');
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  }, [
    draft,
    currentUser,
    profile,
    chatId,
    otherUserId,
    otherUserName,
    otherUserPhotoURL,
  ]);

  const renderItem = ({item, index}) => {
    const isMe = item.senderId === currentUser?.uid;
    const prevMessage = messages[index - 1];
    const showAvatar =
      !isMe && (!prevMessage || prevMessage.senderId !== item.senderId);
    return (
      <View
        style={[
          styles.msgRow,
          isMe ? styles.msgRowMe : styles.msgRowThem,
        ]}>
        {!isMe ? (
          <View style={{width: 28}}>
            {showAvatar ? (
              <Avatar
                uri={item.senderPhotoURL}
                name={item.senderName}
                size={28}
              />
            ) : null}
          </View>
        ) : null}
        <View
          style={[
            styles.bubble,
            isMe ? styles.bubbleMe : styles.bubbleThem,
          ]}>
          <Text
            style={[
              styles.bubbleText,
              isMe ? styles.bubbleTextMe : styles.bubbleTextThem,
            ]}>
            {item.text}
          </Text>
          <Text
            style={[
              styles.bubbleTime,
              isMe ? styles.bubbleTimeMe : styles.bubbleTimeThem,
            ]}>
            {item.createdAt ? timeAgo(item.createdAt) : '...'}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <Icon name="chevron-left" size={26} color={colors.primary} />
        </TouchableOpacity>
        <Avatar
          uri={otherUserPhotoURL}
          name={otherUserName || 'User'}
          size={36}
          ring
        />
        <View style={{flex: 1}}>
          <Text style={styles.headerName} numberOfLines={1}>
            {otherUserName || 'User'}
          </Text>
          <Text style={styles.headerStatus}>Active now</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({animated: true})
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="chat-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No messages yet</Text>
              <Text style={styles.emptySubtitle}>
                Say hello to {otherUserName?.split(' ')[0] || 'them'}! 👋
              </Text>
            </View>
          }
        />

        {/* Input */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Type a message…"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!draft.trim() || sending) && styles.sendBtnDisabled,
            ]}
            onPress={handleSend}
            disabled={!draft.trim() || sending}>
            <Icon name="send" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  headerName: {
    ...typography.label,
    fontWeight: '700',
  },
  headerStatus: {
    ...typography.caption,
    color: colors.success,
  },
  list: {
    padding: spacing.md,
    flexGrow: 1,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    marginBottom: spacing.xs,
    maxWidth: '100%',
  },
  msgRowMe: {
    justifyContent: 'flex-end',
  },
  msgRowThem: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '75%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    ...typography.body,
  },
  bubbleTextMe: {
    color: '#FFFFFF',
  },
  bubbleTextThem: {
    color: colors.text,
  },
  bubbleTime: {
    fontSize: 10,
    marginTop: 2,
  },
  bubbleTimeMe: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  bubbleTimeThem: {
    color: colors.textMuted,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    gap: spacing.xs,
  },
  emptyTitle: {
    ...typography.h3,
    marginTop: spacing.md,
  },
  emptySubtitle: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopColor: colors.divider,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    maxHeight: 100,
    minHeight: 40,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
});
