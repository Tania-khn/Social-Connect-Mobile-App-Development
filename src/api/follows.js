/**
 * Follow / unfollow API layer.
 *
 * Follows are stored as documents in `follows/{followId}` where
 * followId = `${followerId}_${followeeId}`. This makes the
 * relationship unique (you can't follow someone twice) and lets
 * us quickly query:
 *   - who a user follows:  where('followerId', '==', uid)
 *   - who follows a user:  where('followeeId', '==', uid)
 *
 * For performance, also maintain `followingCount` and `followersCount`
 * on each user's profile doc, updated via FieldValue.increment.
 */
import {firestore, COLLECTIONS} from './firebase';

/**
 * Follow another user. Creates a follow doc + increments both
 * users' counters atomically.
 *
 * @param {string} followerId  - the user who is following
 * @param {string} followeeId  - the user being followed
 */
export async function followUser(followerId, followeeId) {
  if (followerId === followeeId) {
    throw new Error('Cannot follow yourself.');
  }
  const followId = `${followerId}_${followeeId}`;
  const batch = firestore().batch();

  // Create the follow document
  batch.set(firestore().collection('follows').doc(followId), {
    followerId,
    followeeId,
    createdAt: firestore.FieldValue.serverTimestamp(),
  });

  // Increment follower's followingCount
  batch.set(
    firestore().collection(COLLECTIONS.USERS).doc(followerId),
    {
      followingCount: firestore.FieldValue.increment(1),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    },
    {merge: true},
  );

  // Increment followee's followersCount
  batch.set(
    firestore().collection(COLLECTIONS.USERS).doc(followeeId),
    {
      followersCount: firestore.FieldValue.increment(1),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    },
    {merge: true},
  );

  await batch.commit();
}

/**
 * Unfollow another user. Removes the follow doc + decrements counters.
 *
 * @param {string} followerId
 * @param {string} followeeId
 */
export async function unfollowUser(followerId, followeeId) {
  const followId = `${followerId}_${followeeId}`;
  const batch = firestore().batch();

  batch.delete(firestore().collection('follows').doc(followId));

  batch.set(
    firestore().collection(COLLECTIONS.USERS).doc(followerId),
    {
      followingCount: firestore.FieldValue.increment(-1),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    },
    {merge: true},
  );

  batch.set(
    firestore().collection(COLLECTIONS.USERS).doc(followeeId),
    {
      followersCount: firestore.FieldValue.increment(-1),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    },
    {merge: true},
  );

  await batch.commit();
}

/**
 * Check if `followerId` is following `followeeId`.
 *
 * @param {string} followerId
 * @param {string} followeeId
 * @returns {Promise<boolean>}
 */
export async function isFollowing(followerId, followeeId) {
  const followId = `${followerId}_${followeeId}`;
  const snap = await firestore().collection('follows').doc(followId).get();
  return snap.exists;
}

/**
 * Subscribe to the current user's following list. Returns an
 * array of followee IDs so the UI can show "Following" state
 * on every profile without an extra query per profile.
 *
 * @param {string} followerId
 * @param {(followeeIds: string[]) => void} onUpdate
 * @param {(error: Error) => void} onError
 */
export function subscribeToFollowing(followerId, onUpdate, onError) {
  return firestore()
    .collection('follows')
    .where('followerId', '==', followerId)
    .onSnapshot(
      snapshot => {
        const ids = snapshot
          ? snapshot.docs.map(d => d.data().followeeId)
          : [];
        onUpdate(ids);
      },
      onError,
    );
}

/**
 * Fetch the list of users that `followerId` is following.
 * @param {string} followerId
 * @returns {Promise<object[]>} array of user docs
 */
export async function getFollowingUsers(followerId) {
  const snap = await firestore()
    .collection('follows')
    .where('followerId', '==', followerId)
    .get();
  const followeeIds = snap.docs.map(d => d.data().followeeId);
  if (followeeIds.length === 0) {
    return [];
  }
  // Fetch user docs in batches of 10 (Firestore `in` limit)
  const userDocs = [];
  for (let i = 0; i < followeeIds.length; i += 10) {
    const batch = followeeIds.slice(i, i + 10);
    const usersSnap = await firestore()
      .collection(COLLECTIONS.USERS)
      .where('uid', 'in', batch)
      .get();
    userDocs.push(...usersSnap.docs.map(d => ({uid: d.id, ...d.data()})));
  }
  return userDocs;
}

/**
 * Fetch the list of users following `followeeId`.
 * @param {string} followeeId
 * @returns {Promise<object[]>} array of user docs
 */
export async function getFollowers(followeeId) {
  const snap = await firestore()
    .collection('follows')
    .where('followeeId', '==', followeeId)
    .get();
  const followerIds = snap.docs.map(d => d.data().followerId);
  if (followerIds.length === 0) {
    return [];
  }
  const userDocs = [];
  for (let i = 0; i < followerIds.length; i += 10) {
    const batch = followerIds.slice(i, i + 10);
    const usersSnap = await firestore()
      .collection(COLLECTIONS.USERS)
      .where('uid', 'in', batch)
      .get();
    userDocs.push(...usersSnap.docs.map(d => ({uid: d.id, ...d.data()})));
  }
  return userDocs;
}
