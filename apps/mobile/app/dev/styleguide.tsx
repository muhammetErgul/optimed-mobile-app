import { useState } from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { HorizontalCarousel } from '@/components/HorizontalCarousel';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PressableScale,
  Screen,
  Skeleton,
  Text,
} from '@/components/ui';
import { motion, radius, spacing, useTheme, type ColorTokens } from '@/theme';

const noop = (): void => undefined;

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
  const { colors, scheme } = useTheme();
  const [text, setText] = useState('');

  // Dev-only screen: never reachable in production builds.
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen>
      <Text variant="title" bold accessibilityRole="header">
        Stil rehberi (geliştirme)
      </Text>
      <Text tone="secondary">{`Aktif tema: ${scheme === 'dark' ? 'koyu' : 'açık'}`}</Text>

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
