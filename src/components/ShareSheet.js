/**
 * ShareSheet — bottom-sheet modal for sharing a post with contacts.
 *
 * Lists all users (except the current user) with search + tap-to-share.
 * Shows "Sent" state on contacts the post has been shared with.
 *
 * In production, sharing would write to a `sharedPosts/{id}` collection
 * in Firestore where the recipient can see posts shared with them.
 */
import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Avatar from './Avatar';
import {useAuth} from '@contexts/AuthContext';
import {firestore, COLLECTIONS} from '@api/firebase';
import {colors, typography, spacing, radii} from '@theme/index';

export default function ShareSheet({visible, post, onClose, onShare}) {
  const {user: currentUser} = useAuth();
  const [contacts, setContacts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [sharedIds, setSharedIds] = useState(new Set());

  // Fetch all users (contacts) when the sheet opens
  useEffect(() => {
    if (!visible) {
      return;
    }
    let cancelled = false;
    async function fetchUsers() {
      try {
        const snap = await firestore()
          .collection(COLLECTIONS.USERS)
          .limit(100)
          .get();
        if (cancelled) {
          return;
        }
        const list = snap.docs
          .map(d => ({uid: d.id, ...d.data()}))
          .filter(u => u.uid !== currentUser?.uid);
        setContacts(list);
        setFiltered(list);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn('Failed to fetch contacts:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchUsers();
    return () => {
      cancelled = true;
    };
  }, [visible, currentUser?.uid]);

  // Filter contacts based on search query
  useEffect(() => {
    if (!query.trim()) {
      setFiltered(contacts);
      return;
    }
    const q = query.trim().toLowerCase();
    setFiltered(
      contacts.filter(
        u =>
          (u.displayName || '').toLowerCase().includes(q) ||
          (u.bio || '').toLowerCase().includes(q),
      ),
    );
  }, [query, contacts]);

  const handleShare = useCallback(
    userId => {
      setSharedIds(prev => {
        const next = new Set(prev);
        if (next.has(userId)) {
          next.delete(userId);
        } else {
          next.add(userId);
        }
        return next;
      });
      onShare?.(post, userId);
    },
    [onShare, post],
  );

  const renderItem = ({item}) => {
    const isShared = sharedIds.has(item.uid);
    return (
      <TouchableOpacity
        style={styles.contactRow}
        onPress={() => handleShare(item.uid)}>
        <Avatar
          uri={item.photoURL}
          name={item.displayName || 'U'}
          size={40}
        />
        <View style={styles.contactMeta}>
          <Text style={styles.contactName} numberOfLines={1}>
            {item.displayName || 'Unknown user'}
          </Text>
          <Text style={styles.contactBio} numberOfLines={1}>
            {item.bio || 'Tap to share'}
          </Text>
        </View>
        <View
          style={[
            styles.sendBadge,
            isShared ? styles.sentBadge : styles.sendBadgeActive,
          ]}>
          <Icon
            name={isShared ? 'check' : 'send'}
            size={12}
            color="#FFFFFF"
          />
          <Text style={styles.sendBadgeText}>
            {isShared ? 'Sent' : 'Send'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={{flex: 1}}>
              <Text style={styles.title}>Share Post</Text>
              <Text style={styles.subtitle}>
                Send this post to your contacts
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Icon name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Post preview */}
          {post ? (
            <View style={styles.postPreview}>
              <View style={styles.postPreviewHeader}>
                <Avatar
                  uri={post.authorPhotoURL}
                  name={post.authorName}
                  size={24}
                />
                <Text style={styles.postPreviewAuthor}>
                  {post.authorName}
                </Text>
              </View>
              <Text style={styles.postPreviewText} numberOfLines={2}>
                {post.content}
              </Text>
            </View>
          ) : null}

          {/* Search bar */}
          <View style={styles.searchBar}>
            <Icon
              name="magnify"
              size={18}
              color={colors.textMuted}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search contacts…"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 ? (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={8}
                style={styles.clearBtn}>
                <Icon
                  name="close-circle"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Contacts list */}
          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={item => item.uid}
              renderItem={renderItem}
              ItemSeparatorComponent={() => <View style={styles.divider} />}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Icon
                    name="account-search-outline"
                    size={40}
                    color={colors.textMuted}
                  />
                  <Text style={styles.emptyText}>
                    {query
                      ? 'No contacts match your search.'
                      : 'No contacts available.'}
                  </Text>
                </View>
              }
              contentContainerStyle={{flexGrow: 1}}
            />
          )}

          {/* Footer */}
          <View style={styles.footer}>
            <Icon
              name="information-outline"
              size={14}
              color={colors.textMuted}
            />
            <Text style={styles.footerText}>
              {sharedIds.size > 0
                ? `Shared with ${sharedIds.size} ${sharedIds.size === 1 ? 'contact' : 'contacts'}`
                : 'Tap a contact to share this post with them.'}
            </Text>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    maxHeight: '85%',
    minHeight: '55%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.divider,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
  },
  title: {
    ...typography.h3,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  postPreview: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: 'rgba(99, 102, 241, 0.04)',
    borderRadius: radii.md,
  },
  postPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  postPreviewAuthor: {
    ...typography.label,
    fontWeight: '700',
    fontSize: 12,
  },
  postPreviewText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    paddingVertical: spacing.sm,
    color: colors.text,
  },
  clearBtn: {
    padding: spacing.xs,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  contactMeta: {
    flex: 1,
  },
  contactName: {
    ...typography.label,
    fontWeight: '600',
  },
  contactBio: {
    ...typography.caption,
    marginTop: 2,
  },
  sendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  sendBadgeActive: {
    backgroundColor: colors.primary,
  },
  sentBadge: {
    backgroundColor: colors.success,
  },
  sendBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginHorizontal: spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopColor: colors.divider,
    borderTopWidth: 1,
    backgroundColor: colors.background,
  },
  footerText: {
    ...typography.caption,
    flex: 1,
  },
});
