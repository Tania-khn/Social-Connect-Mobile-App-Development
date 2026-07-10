/**
 * Messages API layer.
 *
 * Conversations are stored at `chats/{chatId}` where chatId is the
 * sorted pair of participant uids joined by `_`. Each chat document
 * holds metadata (last message, participants) and a `messages`
 * subcollection for individual messages.
 *
 * This shape lets us:
 *  - List conversations for a user with a single `where` query
 *  - Subscribe to messages in real time via onSnapshot
 *  - Send a message atomically (update last message + add message)
 */
import {firestore, COLLECTIONS} from './firebase';

/**
 * Generate a deterministic chat ID from two user IDs.
 * Sorts the IDs so the chat is the same regardless of who initiated.
 */
export function getChatId(userIdA, userIdB) {
  return [userIdA, userIdB].sort().join('_');
}

/**
 * Subscribe to all conversations for a user, ordered by most recent.
 *
 * @param {string} userId
 * @param {(chats: Array<object>) => void} onUpdate
 * @param {(error: Error) => void} onError
 */
export function subscribeToConversations(userId, onUpdate, onError) {
  return firestore()
    .collection(COLLECTIONS.CHATS)
    .where('participantIds', 'array-contains', userId)
    .orderBy('lastMessageAt', 'desc')
    .onSnapshot(
      snapshot => {
        const chats = snapshot
          ? snapshot.docs.map(doc => ({id: doc.id, ...doc.data()}))
          : [];
        onUpdate(chats);
      },
      onError,
    );
}

/**
 * Subscribe to messages in a single chat.
 *
 * @param {string} chatId
 * @param {(messages: Array<object>) => void} onUpdate
 * @param {(error: Error) => void} onError
 */
export function subscribeToMessages(chatId, onUpdate, onError) {
  return firestore()
    .collection(COLLECTIONS.CHATS)
    .doc(chatId)
    .collection('messages')
    .orderBy('createdAt', 'asc')
    .onSnapshot(
      snapshot => {
        const messages = snapshot
          ? snapshot.docs.map(doc => ({id: doc.id, ...doc.data()}))
          : [];
        onUpdate(messages);
      },
      onError,
    );
}

/**
 * Send a message in a chat. Creates the chat document if it doesn't
 * exist (first message), then adds the message to the subcollection.
 * Uses a transaction so the chat metadata and message stay in sync.
 *
 * @param {object} param0
 * @param {string} param0.chatId
 * @param {string[]} param0.participantIds  - [senderId, receiverId]
 * @param {object} param0.participants      - { [uid]: { displayName, photoURL } }
 * @param {string} param0.senderId
 * @param {string} param0.senderName
 * @param {string|null} param0.senderPhotoURL
 * @param {string} param0.text
 */
export async function sendMessage({
  chatId,
  participantIds,
  participants,
  senderId,
  senderName,
  senderPhotoURL,
  text,
}) {
  const chatRef = firestore().collection(COLLECTIONS.CHATS).doc(chatId);
  const messagesRef = chatRef.collection('messages');

  await firestore().runTransaction(async tx => {
    const chatSnap = await tx.get(chatRef);
    const now = firestore.FieldValue.serverTimestamp();

    if (!chatSnap.exists) {
      // First message — create the chat document
      tx.set(chatRef, {
        participantIds,
        participants,
        lastMessage: text,
        lastMessageAt: now,
        lastSenderId: senderId,
        createdAt: now,
      });
    } else {
      // Update last message
      tx.update(chatRef, {
        lastMessage: text,
        lastMessageAt: now,
        lastSenderId: senderId,
      });
    }

    // Add the message
    const msgRef = messagesRef.doc();
    tx.set(msgRef, {
      senderId,
      senderName,
      senderPhotoURL: senderPhotoURL || null,
      text,
      createdAt: now,
    });
  });
}

/**
 * Mark all messages from `otherUserId` as read by clearing the
 * `unreadCount` field. In a production app you'd track per-message
 * read receipts, but this is a simple proxy.
 *
 * @param {string} chatId
 */
export async function markChatRead(chatId) {
  await firestore()
    .collection(COLLECTIONS.CHATS)
    .doc(chatId)
    .update({unreadCount: 0});
}
