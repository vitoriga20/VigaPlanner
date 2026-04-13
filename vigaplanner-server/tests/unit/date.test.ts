import { getTaskDates } from '../../src/utils/date';

describe('getTaskDates', () => {
  test('hybrid + repeatDates truncates by earliest conditionMet', () => {
    const task: any = {
      repeatDates: ['2026-04-01', '2026-04-03', '2026-04-05'],
      completionType: 'hybrid',
      startTime: '2026-04-01',
      endTime: '2026-04-05'
    };

    const records: any[] = [
      { date: '2026-04-03', conditionMet: false },
      { date: '2026-04-03', conditionMet: true }
    ];

    const dates = getTaskDates(task, records);
    expect(dates).toEqual(['2026-04-01', '2026-04-03']);
  });

  test('hybrid + repeatDates returns full set when no conditionMet', () => {
    const task: any = {
      repeatDates: ['2026-04-01', '2026-04-03', '2026-04-05'],
      completionType: 'hybrid',
      startTime: '2026-04-01',
      endTime: '2026-04-05'
    };

    const records: any[] = [{ date: '2026-04-03', conditionMet: false }];
    const dates = getTaskDates(task, records);
    expect(dates).toEqual(['2026-04-01', '2026-04-03', '2026-04-05']);
  });

  test('continuous + start/end generates inclusive dates', () => {
    const task: any = {
      repeatDates: [],
      completionType: 'continuous',
      startTime: '2026-04-01T00:00:00.000Z',
      endTime: '2026-04-03T00:00:00.000Z'
    };

    const dates = getTaskDates(task, []);
    expect(dates).toEqual(['2026-04-01', '2026-04-02', '2026-04-03']);
  });
});

