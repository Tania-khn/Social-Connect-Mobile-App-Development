/**
 * EditPostScreen — edit the text of an existing post.
 *
 * Only the author can edit. The post's image (if any) is preserved
 * — only the text content can be changed.
 */
import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useRoute, useNavigation} from '@react-navigation/native';

import FormTextInput from '@components/FormTextInput';
import GradientButton from '@components/GradientButton';
import {updatePost} from '@api/posts';
import {postSchema} from '@utils/validation';
import {colors, typography, spacing, radii} from '@theme/index';

const MAX_CHARS = 1000;

export default function EditPostScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const {post} = route.params || {};
  const [content, setContent] = useState(post?.content || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert('Cannot save', 'Post content cannot be empty.');
      return;
    }
    if (!post?.id) {
      Alert.alert('Error', 'Post not found.');
      navigation.goBack();
      return;
    }
    setLoading(true);
    try {
      await updatePost(post.id, content);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Could not save', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!post) {
    return (
      <View style={styles.centered}>
        <Text style={{color: colors.textMuted}}>Post not found.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backBtn}>
              <Icon name="chevron-left" size={24} color={colors.primary} />
              <Text style={styles.backText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Post</Text>
            <View style={{width: 80}} />
          </View>

          {/* Original post preview */}
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>ORIGINAL POST</Text>
            <Text style={styles.previewText}>{post.content}</Text>
          </View>

          <FormTextInput
            label="Edit your post"
            value={content}
            onChangeText={setContent}
            placeholder="What's on your mind?"
            multiline
            numberOfLines={6}
          />

          <View style={styles.counterRow}>
            <Text style={styles.counter}>
              {content.length} / {MAX_CHARS}
            </Text>
          </View>

          {post.imageURL ? (
            <Text style={styles.noteText}>
              Note: The attached image cannot be edited — only text changes
              are saved.
            </Text>
          ) : null}

          <GradientButton
            label="Save Changes"
            onPress={handleSave}
            loading={loading}
            disabled={!content.trim() || content === post.content}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    padding: spacing.xxl,
    flexGrow: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
  },
  previewCard: {
    backgroundColor: 'rgba(99, 102, 241, 0.04)',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  previewLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  previewText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  counterRow: {
    alignItems: 'flex-end',
    marginBottom: spacing.md,
    marginTop: -spacing.sm,
  },
  counter: {
    ...typography.caption,
  },
  noteText: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.md,
    fontStyle: 'italic',
  },
});
