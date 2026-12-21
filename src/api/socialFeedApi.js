import { client, USE_MOCK } from './client'
import { delay, mockDb, paginate } from '@/mocks/mockData'

// The real API returns the author in post.author / post.username / post.userAvatar, counts in
// likes/comments and the venue as { id, name }. The page works with a flatter shape, so adapt it.
function normalizePost(p) {
  if (p.user && p.likeCount !== undefined) return p // already in page shape (mock data)
  const author = p.author || {}
  const media = p.mediaList || p.media || []
  return {
    ...p,
    user: { id: author.id, name: author.name || author.fullName || p.username || '', avatar: author.avatar || p.userAvatar || '' },
    venue: typeof p.venue === 'object' && p.venue ? p.venue.name : p.venue || p.venueName || '',
    likeCount: p.likesCount ?? (typeof p.likes === 'number' ? p.likes : 0),
    commentCount: p.commentsCount ?? (typeof p.comments === 'number' ? p.comments : 0),
    imageUrls: media.filter((m) => m.type === 'image').map((m) => m.url).concat(
      media.filter((m) => m.type === 'video' && m.thumbnail).map((m) => m.thumbnail),
    ),
  }
}

// Comments come nested (replies[]); the page shows a flat list with replies right after their parent.
function flattenComments(list = []) {
  return list.flatMap((c) => [{ ...c, user: c.user || { name: c.username } }, ...flattenComments(c.replies || []).map((r) => ({ ...r, isReply: true }))])
}

export const socialFeedApi = {
  list: (page = 1, limit = 10) => {
    if (USE_MOCK) return delay(paginate(mockDb.posts, page, limit))
    return client.get('/social-feed', { params: { page, limit } }).then((r) => ({ ...r.data, data: (r.data.data || []).map(normalizePost) }))
  },
  comments: (postId) => {
    if (USE_MOCK) return delay(mockDb.comments[postId] || [])
    return client.get(`/social-feed/${postId}/comments`).then((r) => ({ ...r.data, data: flattenComments(r.data.data || []) }))
  },
  // Users who liked a post — GET /social-feed/:id/likes
  likes: (postId) => {
    if (USE_MOCK) return delay(mockDb.likes?.[postId] || [])
    return client.get(`/social-feed/${postId}/likes`, { silent: true }).then((r) => r.data)
  },
  remove: (postId) => {
    if (USE_MOCK) {
      mockDb.posts = mockDb.posts.filter((p) => p._id !== postId)
      return delay({ success: true })
    }
    return client.delete(`/social-feed/${postId}`).then((r) => r.data)
  },
}
