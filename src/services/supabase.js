import { createClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/rest\/v1\/?$/, '')
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''

export const supabase = url && key ? createClient(url, key) : null
export const hasSupabase = Boolean(supabase)

export function appUser(session, profile) {
  if (!session?.user) return null
  const metadata = session.user.user_metadata || {}
  return {
    id: session.user.id,
    name: profile?.name || metadata.name || session.user.email?.split('@')[0] || 'Swaply member',
    email: session.user.email || '',
    role: profile?.role || 'user',
    joined: profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Today',
  }
}

export async function loadProfile(userId) {
  if (!supabase) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  return data
}

export async function saveProfileName(userId, name) {
  if (!supabase) throw new Error('Supabase is not configured. Add the project URL and public key.')
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, name: name.trim() }, { onConflict: 'id' })
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function loadPosts() {
  if (!supabase) return []
  const { data, error } = await supabase.from('posts').select('*').eq('status', 'active').order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(normalizePost)
}

export function normalizePost(row) {
  return {
    ...row,
    id: String(row.id),
    free: Boolean(row.free),
    price: Number(row.price || 0),
    images: row.images || [],
    comments: row.comments || [],
    likes: Number(row.likes || 0),
    ownerId: row.owner_id || row.ownerId,
    ownerRole: row.owner_role || row.ownerRole || 'user',
    seller: row.seller || 'Swaply member',
    date: row.date || new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  }
}

export async function insertPost(post, user) {
  const payload = {
    title: post.title, category: post.category, price: post.price, free: post.free,
    condition: post.condition, location: post.location, description: post.description,
    images: post.images || [], seller: user.name, owner_id: user.id, owner_role: 'user',
    status: 'active', likes: 0, comments: [], date: 'Just now',
  }
  const { data, error } = await supabase.from('posts').insert(payload).select().single()
  if (error) throw error
  return normalizePost(data)
}

export async function updatePost(id, patch) {
  const allowed = ['title', 'category', 'price', 'free', 'condition', 'location', 'description', 'images', 'seller', 'status', 'likes', 'comments']
  const dbPatch = Object.fromEntries(allowed.filter(key => key in patch).map(key => [key, patch[key]]))
  if ('ownerId' in patch) dbPatch.owner_id = patch.ownerId
  if ('ownerRole' in patch) dbPatch.owner_role = patch.ownerRole
  const { data, error } = await supabase.from('posts').update(dbPatch).eq('id', id).select().single()
  if (error) throw error
  return normalizePost(data)
}

export async function deletePost(id) {
  const { error } = await supabase.from('posts').delete().eq('id', id)
  if (error) throw error
}
