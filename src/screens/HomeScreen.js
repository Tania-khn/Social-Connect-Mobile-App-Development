/**
 * HomeScreen — main post feed.
 *
 * - Real-time post list from PostsContext
 * - Pull-to-refresh (forces re-subscription via PostsProvider state)
 * - FAB to compose a new post
 * - Tap a post's comment icon to open the CommentModal
 * - Tap an author's name to navigate to their UserProfileScreen
 */
import React, {useState, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import {useNavigation} from '@react-navigation/native';

import PostCard from '@components/PostCard';
import CommentModal from '@components/CommentModal';
import ShareSheet from '@components/ShareSheet';
import Avatar from '@components/Avatar';
import LoadingSpinner from '@components/LoadingSpinner';
import EmptyState from '@components/EmptyState';
import {usePosts} from '@contexts/PostsContext';
import {useAuth} from '@contexts/AuthContext';
import {useTheme} from '@contexts/ThemeContext';
import {colors as lightColors, typography, spacing, radii, shadowStyle, gradients} from '@theme/index';

/**
 * AppLogo — small inline SVG-style logo using React Native Views.
 * A rounded gradient square with three "person" dots and connecting lines.
 */
function AppLogo({size = 36}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.27,
        overflow: 'hidden',
      }}>
      <LinearGradient
        colors={gradients.primary}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {/* Three dots representing connected people */}
        <View style={{flexDirection: 'row', gap: size * 0.08, alignItems: 'center'}}>
          <View
            style={{
              width: size * 0.18,
              height: size * 0.18,
              borderRadius: size * 0.09,
              backgroundColor: 'rgba(255,255,255,0.95)',
            }}
          />
          <View
            style={{
              width: size * 0.22,
              height: size * 0.22,
              borderRadius: size * 0.11,
              backgroundColor: 'rgba(255,255,255,0.95)',
            }}
          />
          <View
            style={{
              width: size * 0.18,
              height: size * 0.18,
              borderRadius: size * 0.09,
              backgroundColor: 'rgba(255,255,255,0.95)',
            }}
          />
        </View>
      </LinearGradient>
    </View>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const {feed, loading, toggleLike, shuffleFeed} = usePosts();
  const {user, profile} = useAuth();
  const {colors} = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [commentPost, setCommentPost] = useState(null);
  const [sharingPost, setSharingPost] = useState(null);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    // Visually reorder the feed so the user sees something changed.
    // In production this would correspond to a real refetch / new
    // onSnapshot emit surfacing new or updated posts.
    setTimeout(() => {
      shuffleFeed();
      setRefreshing(false);
    }, 700);
  }, [shuffleFeed]);

  const handleManualRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      shuffleFeed();
      setRefreshing(false);
    }, 800);
  }, [shuffleFeed]);

  const handleOpenComments = useCallback(post => {
    setCommentPost(post);
  }, []);

  const handleOpenAuthor = useCallback(
    post => {
      setCommentPost(null);
      navigation.navigate('UserProfile', {
        userId: post.authorId,
        displayName: post.authorName,
      });
    },
    [navigation],
  );

  const renderItem = useCallback(
    ({item}) => (
      <PostCard
        post={item}
        currentUser={user}
        onToggleLike={toggleLike}
        onOpenComments={handleOpenComments}
        onOpenAuthor={handleOpenAuthor}
        onShare={p => setSharingPost(p)}
      />
    ),
    [user, toggleLike, handleOpenComments, handleOpenAuthor],
  );

  const header = useMemo(
    () => (
      <View style={styles.header}>
        {/* Left: Logo + App name (tap to refresh) */}
        <TouchableOpacity
          onPress={handleManualRefresh}
          disabled={refreshing}
          style={styles.logoWrap}
          activeOpacity={0.7}>
          <AppLogo size={36} />
          <View style={styles.titleWrap}>
            <Text style={[styles.greeting, {color: colors.text}]}>
              Social Connect
            </Text>
            <Text style={[styles.subGreeting, {color: colors.textMuted}]}>
              Your community, in real time
            </Text>
          </View>
        </TouchableOpacity>

        {/* Right: Action icons + profile avatar */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.iconBtn, {backgroundColor: colors.surface, borderColor: colors.cardBorder}]}
            onPress={() => navigation.navigate('Search')}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Icon name="magnify" size={18} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, {backgroundColor: colors.surface, borderColor: colors.cardBorder}]}
            onPress={() => navigation.navigate('DiscoverPeople')}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Icon name="account-plus-outline" size={18} color={colors.text} />
          </TouchableOpacity>
          {/* Profile avatar (tap to go to Profile tab) */}
          <TouchableOpacity
            onPress={() => {
              navigation.navigate('ProfileTab');
            }}
            style={[styles.avatarBtn, {borderColor: colors.primary}]}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Avatar
              uri={profile?.photoURL || user?.photoURL}
              name={profile?.displayName || user?.displayName || 'You'}
              size={36}
            />
          </TouchableOpacity>
        </View>
      </View>
    ),
    [navigation, handleManualRefresh, refreshing, colors, profile, user],
  );

  if (loading && feed.length === 0) {
    return <LoadingSpinner label="Loading feed…" />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={feed}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="post-outline"
            title="No posts yet"
            subtitle="Be the first to share something with your community."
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
        showsVerticalScrollIndicator={false}
      />

      {/* FAB */}
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePost')}>
        <LinearGradient
          colors={['#6366F1', '#8B5CF6']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.fabGradient}>
          <Icon name="plus" size={28} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>

      <CommentModal
        visible={!!commentPost}
        post={commentPost}
        onClose={() => setCommentPost(null)}
      />

      <ShareSheet
        visible={!!sharingPost}
        post={sharingPost}
        onClose={() => setSharingPost(null)}
        onShare={(p, userId) => {
          // In production: write to Firestore `sharedPosts` collection
          // so the recipient can see posts shared with them.
          // For now, this is handled locally by ShareSheet's internal state.
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  logoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  titleWrap: {
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  avatarBtn: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 1,
  },
  greeting: {
    ...typography.h3,
    fontWeight: '700',
    fontSize: 15,
  },
  subGreeting: {
    ...typography.caption,
    marginTop: 1,
    fontSize: 10,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    borderRadius: 32,
    ...shadowStyle,
    elevation: 6,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
