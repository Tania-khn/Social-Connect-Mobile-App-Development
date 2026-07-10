/**
 * MessagesScreen — list of conversations.
 *
 * Shows all chats the current user is part of, ordered by most recent.
 * Tap the + button to start a new chat with any user.
 */
import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Avatar from '@components/Avatar';
import EmptyState from '@components/EmptyState';
import LoadingSpinner from '@components/LoadingSpinner';
import {useAuth} from '@contexts/AuthContext';
import {firestore, COLLECTIONS} from '@api/firebase';
import {subscribeToConversations, getChatId} from '@api/messages';
import {colors, typography, spacing, radii, shadowStyle} from '@theme/index';
import {timeAgo} from '@utils/time';

export default function MessagesScreen({navigation}) {
  const {user: currentUser} = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [allUsers, setAllUsers] = useState([]);

  // Subscribe to conversations
  React.useEffect(() => {
    if (!currentUser?.uid) {
      return;
    }
    const unsub = subscribeToConversations(
      currentUser.uid,
      list => {
        // Enrich with the other participant's user doc
        setConversations(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, [currentUser?.uid]);

  const fetchAllUsers = useCallback(async () => {
    try {
      const snap = await firestore()
        .collection(COLLECTIONS.USERS)
        .limit(50)
        .get();
      const list = snap.docs
        .map(d => ({uid: d.id, ...d.data()}))
        .filter(u => u.uid !== currentUser?.uid);
      setAllUsers(list);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(err);
    }
  }, [currentUser?.uid]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  const openChat = useCallback(otherUser => {
    setShowNewChat(false);
    navigation.navigate('Chat', {
      otherUserId: otherUser.uid,
      otherUserName: otherUser.displayName,
      otherUserPhotoURL: otherUser.photoURL,
      chatId: getChatId(currentUser.uid, otherUser.uid),
    });
  }, [navigation, currentUser?.uid]);

  const renderItem = ({item}) => {
    // Find the other participant
    const otherId = item.participantIds.find(id => id !== currentUser.uid);
    const otherUser = item.participants?.[otherId] || {};
    return (
      <TouchableOpacity
        style={styles.convCard}
        onPress={() =>
          openChat({
            uid: otherId,
            displayName: otherUser.displayName || 'User',
            photoURL: otherUser.photoURL,
          })
        }>
        <Avatar
          uri={otherUser.photoURL}
          name={otherUser.displayName || 'U'}
          size={48}
          ring
        />
        <View style={styles.convMeta}>
          <View style={styles.convHeader}>
            <Text style={styles.convName} numberOfLines={1}>
              {otherUser.displayName || 'Unknown user'}
            </Text>
            <Text style={styles.convTime}>
              {timeAgo(item.lastMessageAt)}
            </Text>
          </View>
          <Text
            style={[
              styles.convPreview,
              item.unreadCount > 0 && styles.convPreviewUnread,
            ]}
            numberOfLines={1}>
            {item.lastSenderId === currentUser.uid ? 'You: ' : ''}
            {item.lastMessage}
          </Text>
        </View>
        {item.unreadCount > 0 ? (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{item.unreadCount}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return <LoadingSpinner label="Loading conversations…" />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
        <TouchableOpacity
          style={styles.newChatBtn}
          onPress={() => {
            fetchAllUsers();
            setShowNewChat(true);
          }}>
          <Icon name="pencil-outline" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {showNewChat ? (
        <View style={styles.newChatList}>
          <Text style={styles.newChatTitle}>Start a new conversation</Text>
          {allUsers.map(u => (
            <TouchableOpacity
              key={u.uid}
              style={styles.userRow}
              onPress={() => openChat(u)}>
              <Avatar uri={u.photoURL} name={u.displayName} size={40} />
              <View style={{flex: 1}}>
                <Text style={styles.userName}>{u.displayName}</Text>
                <Text style={styles.userBio} numberOfLines={1}>
                  {u.bio || 'Tap to start chatting'}
                </Text>
              </View>
              <Icon name="chat-outline" size={18} color={colors.primary} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <FlatList
        data={conversations}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        ListEmptyComponent={
          <EmptyState
            icon="chat-outline"
            title="No conversations yet"
            subtitle="Tap the pencil button above to start chatting."
          />
        }
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: {
    ...typography.h2,
  },
  newChatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newChatList: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  newChatTitle: {
    ...typography.caption,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  userName: {
    ...typography.label,
    fontWeight: '700',
  },
  userBio: {
    ...typography.caption,
    marginTop: 2,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadowStyle,
  },
  convMeta: {
    flex: 1,
  },
  convHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  convName: {
    ...typography.label,
    fontWeight: '700',
    flex: 1,
  },
  convTime: {
    ...typography.caption,
  },
  convPreview: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: 2,
  },
  convPreviewUnread: {
    color: colors.text,
    fontWeight: '600',
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginHorizontal: spacing.lg,
  },
});
