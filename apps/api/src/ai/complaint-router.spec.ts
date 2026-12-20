import { defaultFollowUpQuestions, routeComplaintToDepartments } from './complaint-router';

describe('complaint-router', () => {
  it('routes Turkish and English complaints to matching Optimed department slugs', () => {
    expect(routeComplaintToDepartments('Kalp çarpıntım ve tansiyon sorunum var').map((r) => r.slug)).toContain(
      'kardiyoloji',
    );
    expect(routeComplaintToDepartments('Dizimde ve omzumda ağrı').map((r) => r.slug)).toContain(
      'ortopedi',
    );
    expect(routeComplaintToDepartments('I have blurry vision').map((r) => r.slug)).toContain('goz');
  });

  it('returns an empty list for generic text without department clues', () => {
    expect(routeComplaintToDepartments('Merhaba randevu almak istiyorum')).toEqual([]);
  });

  it.each(['tr', 'en', 'bg', 'ro', 'ar'] as const)(
    'returns non-diagnostic follow-up questions in %s',
    (locale) => {
      const questions = defaultFollowUpQuestions(locale);
      expect(questions.length).toBeGreaterThanOrEqual(2);
    },
  );
});
