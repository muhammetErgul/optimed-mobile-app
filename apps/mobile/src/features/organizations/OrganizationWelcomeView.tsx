import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { VerifiedOrganizationMembership } from '@optimed/shared';
import { Button, Text } from '@/components/ui';
import { CampaignCard } from '@/features/campaigns/CampaignCard';
import { formatAppointmentDateTimeTr } from '@/features/appointments/dateSlots';
import { radius, spacing, useTheme } from '@/theme';
import { OrganizationVerifyForm } from './OrganizationVerifyForm';

interface Props {
  memberships: VerifiedOrganizationMembership[];
}

export function OrganizationWelcomeView({ memberships }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const [addingAnother, setAddingAnother] = useState(false);

  return (
    <View style={{ gap: spacing.md }}>
      {memberships.map((membership) => (
        <View key={membership.membershipId} style={{ gap: spacing.md }}>
          <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
            <View style={[styles.orgBadge, { backgroundColor: colors.accent }]}>
              <Ionicons name="business" size={20} color={colors.textOnAccent} />
              <Text variant="caption" bold style={{ color: colors.textOnAccent }}>
                {membership.organization.code}
              </Text>
            </View>

            <Text variant="title" bold style={{ color: colors.textOnPrimary }}>
              {membership.organization.name}
            </Text>

            <Text style={{ color: colors.primaryLight }}>
              {t('organization.welcomeMessage', { name: membership.organization.name })}
            </Text>

            <Text variant="caption" style={{ color: colors.primaryLight }}>
              {t('organization.verifiedAtLabel', {
                date: formatAppointmentDateTimeTr(membership.verifiedAt),
              })}
            </Text>
          </View>

          <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
            {t('organization.exclusiveDiscountsHeading')}
          </Text>

          {membership.campaigns.length > 0 ? (
            membership.campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))
          ) : (
            <Text tone="secondary">{t('organization.noExclusiveCampaigns')}</Text>
          )}
        </View>
      ))}

      <Button label={t('home.quickAppointment')} onPress={() => router.push('/appointments/new')} />
      <Button
        label={t('organization.viewOrderDiscountsButton')}
        variant="outline"
        onPress={() => router.navigate('/campaigns')}
      />

      {addingAnother ? (
        <OrganizationVerifyForm onVerified={() => setAddingAnother(false)} />
      ) : (
        <Button
          label={t('organization.addAnotherButton')}
          variant="outline"
          onPress={() => setAddingAnother(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  orgBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
