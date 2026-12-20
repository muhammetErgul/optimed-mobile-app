import assert from 'node:assert/strict';
import test from 'node:test';
import { OPTIMED_INTRO_VIDEO, buildIntroVideoEmbedUrl } from './optimedBrand';

test('buildIntroVideoEmbedUrl builds privacy-enhanced muted autoplay loop URL', () => {
  const url = new URL(buildIntroVideoEmbedUrl(true));
  assert.equal(url.hostname, 'www.youtube-nocookie.com');
  assert.equal(url.pathname, `/embed/${OPTIMED_INTRO_VIDEO.videoId}`);
  assert.equal(url.searchParams.get('autoplay'), '1');
  assert.equal(url.searchParams.get('mute'), '1');
  assert.equal(url.searchParams.get('loop'), '1');
  assert.equal(url.searchParams.get('playlist'), OPTIMED_INTRO_VIDEO.videoId);
  assert.equal(url.searchParams.get('controls'), '0');
  assert.equal(url.searchParams.get('playsinline'), '1');
  assert.equal(url.searchParams.get('rel'), '0');
});

test('buildIntroVideoEmbedUrl enables audio and controls when unmuted', () => {
  const url = new URL(buildIntroVideoEmbedUrl(false));
  assert.equal(url.searchParams.get('mute'), '0');
  assert.equal(url.searchParams.get('controls'), '1');
  assert.equal(url.searchParams.get('autoplay'), '1');
});
