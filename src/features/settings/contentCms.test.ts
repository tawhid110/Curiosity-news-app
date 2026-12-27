import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILT_IN_DISCOVERIES } from '../../shared/data/discoveries';
import {
  analyzeContentPack,
  EXAMPLE_MULTI_PACK_JSON,
  SAMPLE_TEMPLATE_PACK_JSON,
} from './contentCms';

test('CMS analyzer validates starter template and example multi-article pack cleanly', () => {
  const starter = analyzeContentPack(JSON.parse(SAMPLE_TEMPLATE_PACK_JSON), BUILT_IN_DISCOVERIES, []);
  assert.equal(starter.canCommit, true);
  assert.equal(starter.errors.length, 0);
  assert.equal(starter.newDiscoveries.length, 1);

  const example = analyzeContentPack(JSON.parse(EXAMPLE_MULTI_PACK_JSON), BUILT_IN_DISCOVERIES, []);
  assert.equal(example.canCommit, true);
  assert.equal(example.errors.length, 0);
  assert.equal(example.newDiscoveries.length, 2);
});

test('CMS analyzer catches duplicate IDs, built-in collisions, bad source URLs, and invalid quiz answers', () => {
  const brokenPack = {
    packName: 'Broken Test Pack',
    version: '1.0.0',
    discoveries: [
      {
        id: 'sa-01', // collides with built-in
        title: 'Duplicate Built-In Attempt',
        categoryId: 'space-astronomy',
        hook: 'Valid hook summary exceeding fifteen characters easily.',
        body: ['A paragraph long enough to exceed forty characters without any issue at all.'],
        sourceReferences: [{ title: 'Bad URL', publisher: 'Test', url: 'ftp://invalid.example.com' }],
        quizQuestions: [
          {
            id: 'q1',
            discoveryId: 'sa-01',
            question: 'Broken question?',
            options: ['Only two', 'options'],
            correctAnswerIndex: 5,
            explanation: '',
          },
        ],
      },
      {
        id: 'pack-dup-01',
        title: 'First Duplicate Entry',
        categoryId: 'human-body',
        hook: 'A valid hook summary for testing duplicate detection.',
        body: ['A complete scientific explanation paragraph exceeding forty characters cleanly.'],
        sourceReferences: [{ title: 'NIH', publisher: 'NIH', url: 'https://www.nih.gov/' }],
      },
      {
        id: 'pack-dup-01',
        title: 'Second Duplicate Entry',
        categoryId: 'human-body',
        hook: 'A second entry sharing the exact same ID inside one pack.',
        body: ['A complete scientific explanation paragraph exceeding forty characters cleanly.'],
        sourceReferences: [{ title: 'NIH', publisher: 'NIH', url: 'https://www.nih.gov/' }],
      },
    ],
  };

  const result = analyzeContentPack(brokenPack, BUILT_IN_DISCOVERIES, []);
  assert.equal(result.canCommit, false);
  assert.ok(result.skippedBuiltInIds.includes('sa-01'));
  assert.ok(result.errors.some((e) => e.message.includes('built-in')));
  assert.ok(result.errors.some((e) => e.message.includes('Duplicate discovery ID')));
  assert.ok(result.errors.some((e) => e.field.startsWith('sourceReferences')));
  assert.ok(result.errors.some((e) => e.field.startsWith('quizQuestions')));
});

test('CMS analyzer classifies matching previously-imported IDs as safe updates without blocking', () => {
  const initialParsed = JSON.parse(SAMPLE_TEMPLATE_PACK_JSON);
  const firstPass = analyzeContentPack(initialParsed, BUILT_IN_DISCOVERIES, []);
  assert.equal(firstPass.canCommit, true);

  const secondPass = analyzeContentPack(
    initialParsed,
    BUILT_IN_DISCOVERIES,
    firstPass.newDiscoveries,
  );
  assert.equal(secondPass.canCommit, true);
  assert.equal(secondPass.newDiscoveries.length, 0);
  assert.equal(secondPass.updatedDiscoveries.length, 1);
  assert.ok(secondPass.warnings.some((w) => w.message.includes('safely update')));
});
