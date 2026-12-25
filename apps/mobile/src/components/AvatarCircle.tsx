import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { radius, useTheme } from '@/theme';
import { extractInitials } from './avatarInitials';

export { extractInitials } from './avatarInitials';

interface Props {
  name: string;
  size?: number;
  variant?: 'primary' | 'soft' | 'muted';
  photoUrl?: string | null;
}

export function AvatarCircle({ name, size = 50, variant = 'primary', photoUrl }: Props) {
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [photoUrl]);

  const initials = extractInitials(name);
  const showPhoto = Boolean(photoUrl && !imageFailed);

  const bg =
    variant === 'primary' ? colors.primary : variant === 'soft' ? colors.infoLight : colors.border;
  const fg =
    variant === 'primary'
      ? colors.textOnPrimary
      : variant === 'soft'
        ? colors.info
        : colors.textSecondary;

  return (
    <View
      accessible
      accessibilityLabel={name}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: radius.pill,
          backgroundColor: showPhoto ? colors.background : bg,
          borderWidth: showPhoto ? 1 : 0,
          borderColor: colors.border,
          overflow: 'hidden',
        },
      ]}
    >
      {showPhoto && photoUrl ? (
        <Image
          source={{ uri: photoUrl }}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          style={styles.photo}
        />
      ) : (
        <Text variant={size >= 56 ? 'subtitle' : 'body'} bold style={{ color: fg }}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});
