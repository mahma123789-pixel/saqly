import assert from 'node:assert/strict'
import test from 'node:test'
import { canCreatePost, canEditOwnPost, canModeratePost, isAdmin } from '../src/services/postPermissions.js'

const admin = { id: 'admin-1', role: 'admin', name: 'Admin' }
const member = { id: 'member-1', role: 'user', name: 'Member' }
const memberPost = { id: 'post-1', ownerId: 'member-1', ownerRole: 'user', seller: 'Member' }

test('admins do not receive member post-creation or owner-edit permissions', () => {
  assert.equal(isAdmin(admin), true)
  assert.equal(canCreatePost(admin), false)
  assert.equal(canEditOwnPost(admin, memberPost), false)
})

test('members can create posts and edit only their own posts', () => {
  assert.equal(canCreatePost(member), true)
  assert.equal(canEditOwnPost(member, memberPost), true)
  assert.equal(canEditOwnPost({ ...member, id: 'member-2' }, memberPost), false)
})

test('admins can moderate member listings but not their own/admin listings', () => {
  assert.equal(canModeratePost(admin, memberPost), true)
  assert.equal(canModeratePost(admin, { ...memberPost, ownerId: admin.id }), false)
  assert.equal(canModeratePost(admin, { ...memberPost, ownerRole: 'admin' }), false)
  assert.equal(canModeratePost(admin, { seller: admin.name }), false)
  assert.equal(canModeratePost(member, memberPost), false)
})
