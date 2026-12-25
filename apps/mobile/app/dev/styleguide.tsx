import { useState } from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import type { ContentCategoryName } from '@optimed/shared';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import { MedicalIllustration } from '@/components/illustrations/MedicalIllustrations';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PressableScale,
  Screen,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import {
  BookingStepper,
  type WizardStageIndex,
} from '@/features/appointments/BookingStepper';
import {
  SlideVisualAppointment,
  SlideVisualResults,
  SlideVisualTracking,
} from '@/features/onboarding/OnboardingHeroArt';
import { motion, radius, spacing, useTheme, type ColorTokens } from '@/theme';

const noop = (): void => undefined;

const MEDICAL_CATEGORIES: readonly { key: ContentCategoryName; label: string }[] = [
  { key: 'kardiyoloji', label: 'Kardiyoloji' },
  { key: 'beslenme', label: 'Beslenme' },
  { key: 'cocuk_sagligi', label: 'Çocuk Sağlığı' },
  { key: 'kadin_sagligi', label: 'Kadın Sağlığı' },
  { key: 'ortopedi', label: 'Ortopedi' },
  { key: 'duyuru', label: 'Duyuru' },
  { key: 'genel_saglik', label: 'Genel Sağlık' },
];

function Swatch({ name, value }: { name: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View
        style={{
          width: 44,
          height: 44,
          backgroundColor: value,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      />
      <Text variant="caption">{`${name}  ${value}`}</Text>
    </View>
  );
}

export default function StyleGuideScreen() {
  const { colors, scheme, toggleScheme } = useTheme();
  const [text, setText] = useState('');
  const [stage, setStage] = useState<WizardStageIndex>(2);

  // Dev-only screen: never reachable in production builds.
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen>
      <Text variant="title" bold accessibilityRole="header">
        Stil rehberi (geliştirme)
      </Text>
      <Text tone="secondary">{`Aktif tema: ${scheme === 'dark' ? 'koyu' : 'açık'}`}</Text>
      <Button
        label={scheme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
        variant="outline"
        icon={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
        onPress={() => void toggleScheme()}
      />

      <Text variant="subtitle" bold>
        Tanıtım (Onboarding) Sahneleri (Konsept 3)
      </Text>
      <View
        style={{
          backgroundColor: scheme === 'dark' ? '#0E1630' : '#F7F5F0',
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.hairline,
          padding: spacing.md,
          gap: spacing.md,
        }}
      >
        <SlideVisualAppointment />
        <SlideVisualResults />
        <SlideVisualTracking />
      </View>

      <Text variant="subtitle" bold>
        Özel Anatomik & Medikal İllüstrasyonlar
      </Text>
      <View style={{ gap: spacing.sm }}>
        {MEDICAL_CATEGORIES.map((cat) => (
          <Card key={cat.key} variant="layered" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
            <MedicalIllustration category={cat.key} width="100%" height={152} variant="editorial" />
            <View style={{ padding: spacing.sm + 2 }}>
              <Text semibold tone="brand">
                {cat.label}
              </Text>
            </View>
          </Card>
        ))}
      </View>

      <Text variant="subtitle" bold>
        Randevu İlerleme Çubuğu (Etkileşimli)
      </Text>
      <Card variant="layered" style={{ gap: spacing.md }}>
        <BookingStepper activeStage={stage} />
        <SegmentedControl
          value={String(stage) as '1' | '2' | '3'}
          onChange={(val) => setStage(Number(val) as WizardStageIndex)}
          compact
          options={[
            { key: '1', label: 'Hastane' },
            { key: '2', label: 'Bölüm' },
            { key: '3', label: 'Hekim / Saat' },
          ]}
        />
      </Card>

      <Text variant="subtitle" bold>
        Renkler
      </Text>
      {(Object.keys(colors) as (keyof ColorTokens)[]).map((key) => (
        <Swatch key={key} name={key} value={colors[key]} />
      ))}

      <Text variant="subtitle" bold>
        Yazı stilleri
      </Text>
      <Text variant="headline" bold>
        Başlık
      </Text>
      <Text variant="title">Büyük başlık</Text>
      <Text variant="body">Gövde metni</Text>
      <Text variant="caption" tone="secondary">
        Açıklama metni
      </Text>

      <Text variant="subtitle" bold>
        Düğmeler
      </Text>
      <Button label="Hızlı randevu al" onPress={noop} />
      <Button label="E-sonuç" onPress={noop} variant="accent" />
      <Button label="Vazgeç" onPress={noop} variant="outline" />
      <Button label="Yükleniyor" onPress={noop} loading />
      <Button label="Devre dışı" onPress={noop} disabled />

      <Text variant="subtitle" bold>
        Rozetler
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Badge label="Onaylandı" tone="success" />
        <Badge label="Bekliyor" tone="warning" />
        <Badge label="İptal" tone="error" />
        <Badge label="Bilgi" tone="info" />
        <Badge label="Genel" />
      </View>

      <Text variant="subtitle" bold>
        Kart varyantları ve etkileşim
      </Text>
      <Card variant="layered">
        <Text bold>Katmanlı kart (layered)</Text>
        <Text variant="caption" tone="secondary">
          Öne çıkan randevu pass ve gruplanmış yüzeyler için rafine gölge.
        </Text>
      </Card>
      <Card variant="tonal">
        <Text bold>Tonal kart (tonal)</Text>
        <Text variant="caption" tone="secondary">
          Kenarlıksız yumuşak yüzey — tekrar eden kutu görünümünü azaltır.
        </Text>
      </Card>
      <Card variant="standard">
        <Text bold>Standart kart</Text>
        <Text variant="caption" tone="secondary">
          Varsayılan bilgi yüzeyi.
        </Text>
      </Card>
      <Card variant="interactive">
        <Text bold>Etkileşimli kart</Text>
        <Text variant="caption" tone="secondary">
          Dokunulabilir liste ve seçim kartları.
        </Text>
      </Card>
      <Card variant="featured">
        <Text bold>Öne çıkan kart</Text>
        <Text variant="caption" tone="secondary">
          Vurgulu sol turuncu kenarlı önemli duyuru kartı.
        </Text>
      </Card>
      <Card variant="flat">
        <Text bold>Düz kart</Text>
        <Text variant="caption" tone="secondary">
          Yoğun listelerde gölgesiz yüzey.
        </Text>
      </Card>
      <Card selected>
        <Text bold tone="brand">
          Seçili kart durumu
        </Text>
        <Text variant="caption" tone="secondary">
          selected=true ile vurgulanır.
        </Text>
      </Card>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="PressableScale örneği"
        onPress={noop}
        style={{
          padding: spacing.md,
          borderRadius: radius.lg,
          backgroundColor: colors.primaryLight,
          alignItems: 'center',
        }}
      >
        <Text bold tone="brand">
          PressableScale — Basma geri bildirimi
        </Text>
      </PressableScale>
      <HorizontalCarousel snapInterval={172} showIndicator itemCount={3}>
        {[1, 2, 3].map((n) => (
          <Card key={n} style={{ width: 164 }}>
            <Text bold tone="brand">{`Karusel ${n}`}</Text>
            <Text variant="caption" tone="secondary">
              Yatay kaydırma örneği
            </Text>
          </Card>
        ))}
      </HorizontalCarousel>

      <Text variant="subtitle" bold>
        Hareket tokenları (ms)
      </Text>
      <Card variant="flat">
        {(Object.keys(motion) as (keyof typeof motion)[]).map((key) => (
          <Text key={key} variant="caption" tone="secondary">
            {`${key}: ${motion[key]}`}
          </Text>
        ))}
      </Card>

      <Text variant="subtitle" bold>
        Girdi
      </Text>
      <Input label="Ad soyad" value={text} onChangeText={setText} placeholder="Örn. Ad Soyad" />
      <Input label="Telefon" error="Geçerli bir telefon numarası girin." value="" />

      <Text variant="subtitle" bold>
        Durumlar
      </Text>
      <Skeleton height={20} />
      <Skeleton width="60%" />
      <EmptyState
        title="Randevu bulunamadı"
        description="Henüz planlanmış bir randevunuz yok."
        actionLabel="Randevu al"
        onAction={noop}
      />
      <ErrorState onRetry={noop} />
    </Screen>
  );
}
