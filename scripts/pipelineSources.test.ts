import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCanonicalSourceHash,
  countWords,
  MIN_ABSTRACT_WORDS,
  reconstructOpenAlexAbstract,
} from './pipelineSources';

test('OpenAlex abstract inverted index reconstructs plain text in exact positional order', () => {
  const reconstructed = reconstructOpenAlexAbstract({
    Europa: [0],
    harbors: [1],
    a: [2, 5],
    salty: [3],
    ocean: [4],
    below: [6],
    'ice.': [7],
  });
  assert.equal(reconstructed, 'Europa harbors a salty ocean a below ice.');
  assert.equal(reconstructOpenAlexAbstract(null), '');
});

test('canonical source hash normalizes trailing slashes and host casing consistently', () => {
  const h1 = computeCanonicalSourceHash('https://ARXIV.ORG/abs/2601.12345/');
  const h2 = computeCanonicalSourceHash('https://arxiv.org/abs/2601.12345#top');
  assert.equal(h1, h2);
  assert.equal(h1.length, 24);
});

test('word counter enforces the 50-word abstract quality threshold', () => {
  const shortText = Array(49).fill('science').join(' ');
  const longText = Array(50).fill('science').join(' ');
  assert.equal(countWords(shortText) < MIN_ABSTRACT_WORDS, true);
  assert.equal(countWords(longText) >= MIN_ABSTRACT_WORDS, true);
});
