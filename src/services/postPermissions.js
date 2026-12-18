/** Frontend UX guards only; the backend must repeat every authorization check. */
export const isAdmin = user => user?.role === 'admin'

export const canCreatePost = user => Boolean(user && user.role === 'user')

export const canEditOwnPost = (user, post) => Boolean(
  user
  && user.role === 'user'
  && post
  && (post.ownerId ? post.ownerId === user.id : post.seller === user.name),
)

export const canModeratePost = (user, post) => Boolean(
  isAdmin(user)
  && post
  && (post.ownerId ? post.ownerId !== user.id : post.seller !== user.name)
  && post.ownerRole !== 'admin',
)
