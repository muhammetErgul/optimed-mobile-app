import { useState } from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Screen,
  Skeleton,
  Text,
} from '@/components/ui';
import { spacing, useTheme, type ColorTokens } from '@/theme';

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
        Kart ve girdi
      </Text>
      <Card>
        <Text bold>Örnek kart</Text>
        <Text tone="secondary">Kart içeriği burada görünür.</Text>
      </Card>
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
