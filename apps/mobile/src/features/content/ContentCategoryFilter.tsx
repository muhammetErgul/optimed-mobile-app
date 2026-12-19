import { Ionicons } from '@expo/vector-icons';
import { CONTENT_CATEGORIES, type ContentCategoryName } from '@optimed/shared';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { MIN_TOUCH_TARGET, radius, spacing, useTheme } from '@/theme';
import { CONTENT_CATEGORY_VISUALS } from './contentMeta';

interface Props {
  selectedCategory: ContentCategoryName | null;
  savedOnly: boolean;
  onSelectCategory: (category: ContentCategoryName | null) => void;
  onToggleSavedOnly: () => void;
}

export function ContentCategoryFilter({
  selectedCategory,
  savedOnly,
  onSelectCategory,
  onToggleSavedOnly,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const isAllActive = selectedCategory === null && !savedOnly;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={t('feed.filterAll')}
        accessibilityState={{ selected: isAllActive }}
        onPress={() => {
          if (savedOnly) onToggleSavedOnly();
          onSelectCategory(null);
        }}
        style={[
          styles.chip,
          {
            backgroundColor: isAllActive ? colors.primary : colors.surface,
            borderColor: isAllActive ? colors.primary : colors.border,
          },
        ]}
      >
        <Ionicons
          name="apps-outline"
          size={15}
          color={isAllActive ? colors.textOnPrimary : colors.textBrand}
        />
        <Text
          variant="caption"
          bold
          style={{ color: isAllActive ? colors.textOnPrimary : colors.textBrand }}
        >
          {t('feed.filterAll')}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={t('feed.filterSaved')}
        accessibilityState={{ checked: savedOnly }}
        onPress={onToggleSavedOnly}
        style={[
          styles.chip,
          {
            backgroundColor: savedOnly ? colors.accent : colors.surface,
            borderColor: savedOnly ? colors.accent : colors.border,
          },
        ]}
      >
        <Ionicons
          name={savedOnly ? 'bookmark' : 'bookmark-outline'}
          size={15}
          color={savedOnly ? colors.textOnAccent : colors.textBrand}
        />
        <Text
          variant="caption"
          bold
          style={{ color: savedOnly ? colors.textOnAccent : colors.textBrand }}
        >
          {t('feed.filterSaved')}
        </Text>
      </Pressable>

      {CONTENT_CATEGORIES.map((cat) => {
        const active = selectedCategory === cat;
        const visual = CONTENT_CATEGORY_VISUALS[cat];
        const label = t(`feed.category_${cat}`);
        return (
          <Pressable
            key={cat}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onSelectCategory(active ? null : cat)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.primary : colors.surface,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name={visual.icon}
              size={15}
              color={active ? colors.textOnPrimary : colors.info}
            />
            <Text
              variant="caption"
              bold
              style={{ color: active ? colors.textOnPrimary : colors.textBrand }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
