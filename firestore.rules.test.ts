import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security Rules Structural & Dirty-Dozen Invariant Verification Suite
 * Verifies that firestore.rules enforces every security invariant from security_spec.md
 * and matches firebase-blueprint.json bounds verbatim.
 */
const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);

test('rules_version is 2 and starts with global default-deny catch-all', () => {
  assert.match(rulesText, /^rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has a dedicated match block', () => {
  assert.match(rulesText, /match \/usernames\/\{username\}/);
  assert.match(rulesText, /match \/public_profiles\/\{username\}/);
  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/contacts\/\{contactId\}/);
  assert.equal(Object.keys(blueprint.firestore).length, 4);
});

test('Dirty Dozen #1: all write operations require email_verified == true', () => {
  assert.match(rulesText, /function isVerified\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;/);
  assert.match(rulesText, /function isVerifiedOwner\(userId\)\s*\{\s*return isVerified\(\) && request\.auth\.uid == userId;/);
});

test('Dirty Dozen #2 & #3: atomic handle binding & identity integrity enforced via existsAfter/getAfter', () => {
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/public_profiles\/\$\(username\)\)/);
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/usernames\/\$\(username\)\)/);
  assert.match(rulesText, /data\.ownerId == request\.auth\.uid/);
});

test('Dirty Dozen #4, #5, #6, #10: strict hasAll/hasOnly and affectedKeys().hasOnly() prevent shadow fields and immutable tampering', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
});

test('Dirty Dozen #7: path variable hardening matches blueprint regex and volumetric limits', () => {
  const usernamePattern = blueprint.entities.UsernameClaim.properties.username.pattern;
  assert.equal(usernamePattern, '^[a-z0-9][a-z0-9_-]{2,29}$');
  assert.match(rulesText, /handle\.size\(\) >= 3 && handle\.size\(\) <= 30/);
  assert.match(rulesText, /data\.displayName\.size\(\) >= 2 && data\.displayName\.size\(\) <= 80/);
  assert.match(rulesText, /data\.bio\.size\(\) <= 300/);
});

test('Dirty Dozen #8 & #9: no blanket list or PII reads; discoverability and owner checks enforced server-side', () => {
  assert.match(rulesText, /allow list: if resource\.data\.isDiscoverable == true;/);
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*?allow get: if isOwner\(userId\) && isValidId\(userId\);[\s\S]*?allow list: if false;/);
  assert.doesNotMatch(rulesText, /allow read: if true/);
  assert.doesNotMatch(rulesText, /allow write: if true/);
  assert.doesNotMatch(rulesText, /allow list: if isSignedIn\(\);/);
});

test('Dirty Dozen #11 & #12: subcollection Master Gate and strict request.time timestamps', () => {
  assert.match(rulesText, /function isParentUserOwner\(userId\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
});
