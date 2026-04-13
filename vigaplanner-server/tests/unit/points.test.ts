import { getLevelByPoints, getProgressToNextLevel } from '../../src/services/points.service';

describe('level helpers', () => {
  test('getLevelByPoints: boundaries', () => {
    expect(getLevelByPoints(0).level).toBe(1);
    expect(getLevelByPoints(99).level).toBe(1);
    expect(getLevelByPoints(100).level).toBe(2);
    expect(getLevelByPoints(300).level).toBe(3);
    expect(getLevelByPoints(6000).level).toBe(9);
    expect(getLevelByPoints(10000).level).toBe(10);
  });

  test('getProgressToNextLevel returns correct percentage', () => {
    expect(getProgressToNextLevel(0)).toBe(0);
    expect(getProgressToNextLevel(50)).toBe(50);
    expect(getProgressToNextLevel(100)).toBe(0);
    expect(getProgressToNextLevel(1500)).toBe(0);
    expect(getProgressToNextLevel(10000)).toBe(100);
  });
});

