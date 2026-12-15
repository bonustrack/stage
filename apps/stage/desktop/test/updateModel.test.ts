import { describe, expect, test } from 'bun:test';
import { installsInPlace, releasePageUrl } from '../src/updateModel';

describe('installsInPlace', () => {
  test('windows and linux install downloaded updates themselves', () => {
    expect(installsInPlace('win32')).toBe(true);
    expect(installsInPlace('linux')).toBe(true);
  });

  test('macOS only offers the download until builds carry a Developer ID signature', () => {
    expect(installsInPlace('darwin')).toBe(false);
  });
});

describe('release links', () => {
  test('point at the shared v<version> GitHub release', () => {
    expect(releasePageUrl('0.1.3')).toBe('https://github.com/bonustrack/stage/releases/tag/v0.1.3');
  });
});
