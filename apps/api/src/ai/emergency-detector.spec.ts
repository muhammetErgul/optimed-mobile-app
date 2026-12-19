import { detectEmergency, emergencyGuidance } from './emergency-detector';
import type { AppointmentAssistantLocale } from '@optimed/shared';

describe('detectEmergency', () => {
  it.each([
    ['tr', 'Göğsümde ağrı var'],
    ['tr', 'Nefes alamıyorum'],
    ['tr', 'Bilincimi kaybettim'],
    ['en', 'I have chest pain'],
    ['en', 'I am having difficulty breathing'],
    ['en', 'I lost consciousness'],
    ['bg', 'Имам болка в гърдите'],
    ['bg', 'Имам затруднено дишане'],
    ['bg', 'Загубих съзнание'],
    ['ro', 'Am durere în piept'],
    ['ro', 'Am dificultăți de respirație'],
    ['ro', 'Mi-am pierdut cunoștința'],
    ['ar', 'أشعر بألم في الصدر'],
    ['ar', 'أعاني من ضيق في التنفس'],
    ['ar', 'فقدت الوعي'],
  ] as const)(
    'detects an emergency symptom in %s',
    (locale: AppointmentAssistantLocale, message: string) => {
      expect(detectEmergency(message, locale)).toBe(true);
    },
  );

  it('does not flag an ordinary appointment request', () => {
    expect(detectEmergency('Kardiyoloji için gelecek haftaya randevu arıyorum.', 'tr')).toBe(false);
  });

  it.each([
    ['tr', 'Göğüs ağrım yok'],
    ['tr', 'Göğsüm ağrımıyor'],
    ['en', 'I have no chest pain'],
    ['en', 'I am not short of breath'],
    ['ro', 'Nu am durere în piept'],
    ['en', 'I do not have suicidal thoughts'],
    ['en', 'I know my chest feels fine'],
    ['en', 'No bleeding, just need a checkup'],
    ['tr', 'Kanamam yok, kontrol için randevu istiyorum'],
    ['bg', 'Нямам инсулт'],
  ] as const)('does not flag a clearly denied symptom in %s', (locale, message) => {
    expect(detectEmergency(message, locale)).toBe(false);
  });

  it('still flags a different symptom when another one is denied', () => {
    expect(detectEmergency('No chest pain, but I am having difficulty breathing.', 'en')).toBe(
      true,
    );
  });

  it.each(['tr', 'en', 'bg', 'ro', 'ar'] as const)('returns fixed 112 guidance in %s', (locale) => {
    expect(emergencyGuidance(locale)).toContain('112');
  });
});
