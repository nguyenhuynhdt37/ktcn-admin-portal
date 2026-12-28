import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countUnavailableImages } from '../src/shared/utils/contentImages.ts'

test('only images readers cannot open are reported', () => {
  const img = (src) => `<p><img class="x" src="${src}" alt=""></p>`
  for (const src of [
    'file:///C:/Users/a/clip_image001.png',
    '/data/120/upload/a.jpg',
    'https://scontent.fhan5-6.fna.fbcdn.net/v/a.jpg?oh=1',
  ])
    assert.equal(countUnavailableImages(img(src)), 1, src)
  for (const src of ['https://media.example/a.jpg', '/images/a.png', 'https://example.com/fbcdn.net/a.jpg'])
    assert.equal(countUnavailableImages(img(src)), 0, src)
  assert.equal(countUnavailableImages('<a href="/data/1.pdf">tệp</a>'), 0)
  assert.equal(countUnavailableImages(''), 0)
})
