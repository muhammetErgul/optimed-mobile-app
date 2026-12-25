import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppTabBar } from '@/components/AppTabBar';
import { useTheme } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const TAB_ICONS: Record<string, { active: IconName; inactive: IconName }> = {
  index: { active: 'home', inactive: 'home-outline' },
  appointments: { active: 'calendar', inactive: 'calendar-outline' },
  results: { active: 'document-text', inactive: 'document-text-outline' },
  campaigns: { active: 'pricetag', inactive: 'pricetag-outline' },
  profile: { active: 'person', inactive: 'person-outline' },
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const tab = (name: keyof typeof TAB_ICONS & string, title: string) => (
    <Tabs.Screen
      name={name}
      options={{
        title,
        tabBarAccessibilityLabel: title,
        tabBarIcon: ({ color, size, focused }) => {
          const pair = TAB_ICONS[name];
          const iconName = pair ? (focused ? pair.active : pair.inactive) : 'ellipse-outline';
          return (
            <Ionicons
              name={iconName}
              size={size}
              color={typeof color === 'string' ? color : colors.textSecondary}
            />
          );
        },
      }}
    />
  );

  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      {tab('index', t('tabs.home'))}
      {tab('appointments', t('tabs.appointments'))}
      {tab('results', t('tabs.results'))}
      {tab('campaigns', t('tabs.campaigns'))}
      {tab('profile', t('tabs.profile'))}
    </Tabs>
  );
}
