import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearImageStatusCache,
  getCachedImageStatus,
  isValidImageUrl,
  markImageFailed,
  markImageLoaded,
} from '../../components/imageValidator';
import { CATEGORIES } from '../categories';
import { BUILT_IN_DISCOVERIES } from './index';

test('built-in science catalog contains 72 unique discoveries (9 per category) and 360 valid quiz questions', () => {
  assert.equal(BUILT_IN_DISCOVERIES.length, 72);

  const seenIds = new Set<string>();
  const seenQuestionIds = new Set<string>();
  const countByCategory = new Map<string, number>();

  for (const d of BUILT_IN_DISCOVERIES) {
    assert.ok(!seenIds.has(d.id), `Duplicate discovery ID: ${d.id}`);
    seenIds.add(d.id);
    countByCategory.set(d.categoryId, (countByCategory.get(d.categoryId) ?? 0) + 1);

    assert.ok(d.title.trim().length >= 10, `Short title on ${d.id}`);
    assert.ok(d.hook.trim().length >= 25, `Short hook on ${d.id}`);
    assert.ok(d.didYouKnow.trim().length >= 20, `Missing didYouKnow on ${d.id}`);

    const wordCount = d.body.join(' ').trim().split(/\s+/).length;
    assert.ok(wordCount >= 120, `Article ${d.id} too short (${wordCount} words)`);

    assert.ok(d.sourceReferences.length >= 1, `Missing sourceReferences on ${d.id}`);
    for (const ref of d.sourceReferences) {
      assert.ok(ref.url.startsWith('https://'), `Invalid URL on ${d.id}: ${ref.url}`);
      assert.ok(ref.publisher.trim().length > 0, `Missing publisher on ${d.id}`);
    }

    assert.equal(d.quizQuestions.length, 5, `Expected 5 quiz questions on ${d.id}`);
    for (const q of d.quizQuestions) {
      assert.ok(!seenQuestionIds.has(q.id), `Duplicate question ID: ${q.id}`);
      seenQuestionIds.add(q.id);
      assert.equal(q.discoveryId, d.id);
      assert.equal(q.options.length, 4);
      assert.ok(
        Number.isInteger(q.correctAnswerIndex) && q.correctAnswerIndex >= 0 && q.correctAnswerIndex <= 3,
      );
      assert.ok(q.explanation.trim().length >= 15, `Missing explanation on ${q.id}`);
    }
  }

  assert.equal(seenQuestionIds.size, 360);
  for (const cat of CATEGORIES) {
    assert.equal(countByCategory.get(cat.id), 9, `Expected 9 articles in ${cat.id}`);
  }
});

test('imageValidator validates safe URLs and tracks cached load/error state', () => {
  clearImageStatusCache();
  assert.equal(isValidImageUrl('/src/assets/images/hero_neutron_star_1798387567414.jpg'), true);
  assert.equal(isValidImageUrl('https://images.example.org/photo.jpg'), true);
  assert.equal(isValidImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidImageUrl(''), false);
  assert.equal(isValidImageUrl(undefined), false);

  const testUrl = '/src/assets/images/test.jpg';
  assert.equal(getCachedImageStatus(testUrl), undefined);
  markImageLoaded(testUrl);
  assert.equal(getCachedImageStatus(testUrl), 'loaded');
  markImageFailed(testUrl);
  assert.equal(getCachedImageStatus(testUrl), 'failed');
});
