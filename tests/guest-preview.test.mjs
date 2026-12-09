import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isGuestUser, canAccessMission } from '../src/utils/guestPreview.js';
import { isDeveloper } from '../src/utils/userRole.js';

test('guest can reach the next preview mission', () => {
  const guest = { isGuest: true, user: { role: 'guest', email: null } };
  assert.equal(isGuestUser(guest), true);
  assert.equal(canAccessMission(guest, 1), true);
  assert.equal(canAccessMission(guest, 2), false);
});

test('developer email has unrestricted mission access even with stale guest state', () => {
  const developer = { isGuest: true, user: { email: ' Deepkanair8@gmail.com ', role: 'user' } };
  assert.equal(isDeveloper(developer.user), true);
  assert.equal(isGuestUser(developer), false);
  assert.equal(canAccessMission(developer, 20), true);
});
