import { Injectable } from '@nestjs/common';
import type { AiLocale, FoodMealType, TriageSeverity } from '@optimed/shared';
import type {
  AiProvider,
  AiProviderInput,
  DigitalTriageProviderInput,
  FoodCalorieProviderInput,
  RecommendationProviderInput,
  ResultExplanationProviderInput,
} from './ai.provider';

const APPOINTMENT_REPLIES: Record<AiLocale, { empty: string; none: string; slots: string }> = {
  tr: {
    empty: 'Randevu aramanıza yardımcı olayım. Şube, bölüm, hekim ve tarih tercihlerinizi seçin.',
    none: 'Bu ölçütlerle uygun randevu saati bulunamadı. Farklı bir tarih veya hekim seçebilirsiniz.',
    slots: 'Seçtiğiniz ölçütlere göre uygun saatler aşağıda. Randevunuz henüz oluşturulmadı.',
  },
  en: {
    empty: 'I can help find an appointment. Choose a branch, department, clinician, and date.',
    none: 'No available appointment times match these choices. Try another date or clinician.',
    slots: 'Here are available times matching your choices. No appointment has been booked.',
  },
  bg: {
    empty: 'Ще помогна да намерите час. Изберете филиал, отделение, лекар и дата.',
    none: 'Няма свободни часове според тези критерии. Опитайте друга дата или лекар.',
    slots: 'Ето свободните часове според избора ви. Все още няма записан час.',
  },
  ro: {
    empty: 'Vă ajut să găsiți o programare. Alegeți o filială, un departament, un medic și o dată.',
    none: 'Nu există ore disponibile pentru aceste opțiuni. Încercați altă dată sau alt medic.',
    slots: 'Iată orele disponibile conform alegerilor dvs. Programarea nu a fost încă făcută.',
  },
  ar: {
    empty: 'سأساعدك في العثور على موعد. اختر الفرع والقسم والطبيب والتاريخ.',
    none: 'لا توجد مواعيد متاحة لهذه الخيارات. جرّب تاريخًا أو طبيبًا آخر.',
    slots: 'هذه هي الأوقات المتاحة وفقًا لاختياراتك. لم يتم حجز أي موعد بعد.',
  },
};

const SEVERITY_LABELS: Record<AiLocale, Record<TriageSeverity, string>> = {
  tr: { mild: 'hafif', moderate: 'orta', severe: 'yüksek' },
  en: { mild: 'mild', moderate: 'moderate', severe: 'high' },
  bg: { mild: 'лека', moderate: 'умерена', severe: 'висока' },
  ro: { mild: 'ușoară', moderate: 'moderată', severe: 'ridicată' },
  ar: { mild: 'خفيفة', moderate: 'متوسطة', severe: 'مرتفعة' },
};

const MEAL_LABELS: Record<AiLocale, Record<FoodMealType, string>> = {
  tr: { breakfast: 'kahvaltı', lunch: 'öğle yemeği', dinner: 'akşam yemeği', snack: 'ara öğün' },
  en: { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner', snack: 'snack' },
  bg: { breakfast: 'закуска', lunch: 'обяд', dinner: 'вечеря', snack: 'междинно хранене' },
  ro: { breakfast: 'mic dejun', lunch: 'prânz', dinner: 'cină', snack: 'gustare' },
  ar: { breakfast: 'إفطار', lunch: 'غداء', dinner: 'عشاء', snack: 'وجبة خفيفة' },
};

function formatTriageReply(input: DigitalTriageProviderInput): string {
  const { departmentName, severity, durationDays, symptomCount } = input.context;
  const sev = SEVERITY_LABELS[input.locale][severity];
  const days = durationDays === null ? '-' : String(durationDays);

  switch (input.locale) {
    case 'tr':
      return `${departmentName} randevusu için yapılandırılmış ön görüşme özeti hazırlandı. Şiddet: ${sev}, süre: ${days} gün, ek belirti sayısı: ${symptomCount}. Bu özet hekiminiz tarafından değerlendirilecektir.`;
    case 'en':
      return `A structured pre-visit summary has been prepared for ${departmentName}. Intensity: ${sev}, duration: ${days} days, extra symptom count: ${symptomCount}. Your clinician will review this note.`;
    case 'bg':
      return `Подготвено е структурирано обобщение преди прегледа за ${departmentName}. Интензитет: ${sev}, продължителност: ${days} дни, допълнителни симптоми: ${symptomCount}. Лекарят ще го прегледа.`;
    case 'ro':
      return `A fost pregătit un rezumat structurat înainte de consultație pentru ${departmentName}. Intensitate: ${sev}, durată: ${days} zile, simptome suplimentare: ${symptomCount}. Medicul îl va analiza.`;
    case 'ar':
      return `تم إعداد ملخص منظم قبل الزيارة لقسم ${departmentName}. الشدة: ${sev}، المدة: ${days} يوم، عدد الأعراض الإضافية: ${symptomCount}. سيراجعه طبيبك.`;
  }
}

function formatResultReply(input: ResultExplanationProviderInput): string {
  const { metricCount, abnormalCount, hasReportText } = input.context;

  switch (input.locale) {
    case 'tr':
      if (metricCount === 0 && hasReportText) {
        return 'Raporunuz görüntüleme veya metin bazlı bir kayıt içeriyor. Ayrıntılı yorum ve bir sonraki adımlar için lütfen resmi raporu hekiminizle birlikte gözden geçirin.';
      }
      return abnormalCount > 0
        ? `Bu kayıtta ${metricCount} ölçümden ${abnormalCount} tanesi referans aralığı dışında görünüyor. Tek başına bu değerler kesin bir anlam taşımaz; lütfen hekiminizle paylaşın.`
        : `Bu kayıttaki ${metricCount} ölçüm belirtilen referans aralıkları içinde görünüyor. Genel değerlendirme için hekiminizle görüşebilirsiniz.`;
    case 'en':
      if (metricCount === 0 && hasReportText) {
        return 'This record contains narrative or imaging findings. Please review the official report with your clinician for full context.';
      }
      return abnormalCount > 0
        ? `${abnormalCount} of ${metricCount} values fall outside the listed reference range. Single numbers do not tell the whole story; please discuss them with your clinician.`
        : `All ${metricCount} listed values fall within the reference range. Review the full report with your clinician during follow-up.`;
    case 'bg':
      return abnormalCount > 0
        ? `${abnormalCount} от ${metricCount} показателя са извън референтните граници. Моля, обсъдете официалния резултат с вашия лекар.`
        : `Всички ${metricCount} показателя са в референтните граници. За пълна оценка се консултирайте с лекар.`;
    case 'ro':
      return abnormalCount > 0
        ? `${abnormalCount} din ${metricCount} valori se află în afara intervalului de referință. Vă rugăm să discutați rezultatul oficial cu medicul dvs.`
        : `Toate cele ${metricCount} valori se află în intervalul de referință. Discutați raportul complet cu medicul dvs.`;
    case 'ar':
      return abnormalCount > 0
        ? `توجد ${abnormalCount} من أصل ${metricCount} قياسات خارج النطاق المرجعي. يُرجى مراجعة التقرير الرسمي مع طبيبك.`
        : `جميع القياسات (${metricCount}) ضمن النطاق المرجعي المذكور. يُرجى مراجعة التقرير مع طبيبك عند المتابعة.`;
  }
}

function formatFoodCalorieReply(input: FoodCalorieProviderInput): string {
  const { mealType, estimatedKcalMin, estimatedKcalMax } = input.context;
  const meal = MEAL_LABELS[input.locale][mealType];

  switch (input.locale) {
    case 'tr':
      return `Seçilen ${meal} görseli için demo tabanlı yaklaşık enerji aralığı ${estimatedKcalMin}–${estimatedKcalMax} kcal olarak hesaplandı. Gerçek değer porsiyon ve içeriğe göre değişir.`;
    case 'en':
      return `Demo estimate for the selected ${meal} photo: approximately ${estimatedKcalMin}–${estimatedKcalMax} kcal. Actual energy depends on portion size and ingredients.`;
    case 'bg':
      return `Примерна оценка за избраното хранене (${meal}): приблизително ${estimatedKcalMin}–${estimatedKcalMax} kcal. Реалните стойности зависят от порцията.`;
    case 'ro':
      return `Estimare demonstrativă pentru ${meal}: aproximativ ${estimatedKcalMin}–${estimatedKcalMax} kcal. Valorile reale depind de porție și ingrediente.`;
    case 'ar':
      return `تقدير تجريبي لوجبة ${meal}: حوالي ${estimatedKcalMin}–${estimatedKcalMax} سعرة حرارية. تختلف القيم الفعلية حسب حجم الحصة والمكونات.`;
  }
}

function formatRecommendationReply(input: RecommendationProviderInput): string {
  const { abnormalMetricCount, upcomingAppointmentCount } = input.context;

  switch (input.locale) {
    case 'tr':
      return `Anonim profil özetinize göre (${upcomingAppointmentCount} yaklaşan randevu, ${abnormalMetricCount} referans dışı ölçüm) genel takip ve hazırlık önerileri listelendi.`;
    case 'en':
      return `Based on your anonymized summary (${upcomingAppointmentCount} upcoming visits, ${abnormalMetricCount} out-of-range values), general preparation and follow-up ideas are listed below.`;
    case 'bg':
      return `Въз основа на анонимното обобщение (${upcomingAppointmentCount} предстоящи посещения, ${abnormalMetricCount} стойности извън граници) са изброени общи насоки.`;
    case 'ro':
      return `Pe baza rezumatului anonimizat (${upcomingAppointmentCount} programări viitoare, ${abnormalMetricCount} valori în afara intervalului), sunt afișate sugestii generale.`;
    case 'ar':
      return `استنادًا إلى ملخصك المجهول الهوية (${upcomingAppointmentCount} مواعيد قادمة، ${abnormalMetricCount} قياسات خارج النطاق)، تم عرض إرشادات عامة للاستعداد والمتابعة.`;
  }
}

@Injectable()
export class MockAiProvider implements AiProvider {
  readonly name = 'mock';

  async respond(input: AiProviderInput): Promise<string> {
    switch (input.module) {
      case 'appointment_assistant': {
        if (input.slots.length > 0) return APPOINTMENT_REPLIES[input.locale].slots;
        const { hospitalId, departmentId, doctorId, date } = input.preferences;
        return hospitalId && departmentId && doctorId && date
          ? APPOINTMENT_REPLIES[input.locale].none
          : APPOINTMENT_REPLIES[input.locale].empty;
      }
      case 'digital_triage':
        return formatTriageReply(input);
      case 'result_explanation':
        return formatResultReply(input);
      case 'food_calorie':
        return formatFoodCalorieReply(input);
      case 'recommendation':
        return formatRecommendationReply(input);
    }
  }
}
