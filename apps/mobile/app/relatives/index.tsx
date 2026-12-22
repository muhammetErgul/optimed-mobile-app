import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { PatientRelative, RelativeInvitationResponse } from '@optimed/shared';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Button, Card, Screen, SegmentedControl, Text } from '@/components/ui';
import { DependentPatientForm } from '@/features/patients/DependentPatientForm';
import { InvitationClaimForm } from '@/features/patients/InvitationClaimForm';
import { RelativeInvitationForm } from '@/features/patients/RelativeInvitationForm';
import {
  useApproveRelative,
  useClaimRelativeInvitation,
  useCreateDependent,
  useCreateRelativeInvitation,
  usePatientRelations,
  useRejectRelative,
  useRevokeRelative,
} from '@/features/patients/usePatientRelations';
import { confirmAction } from '@/lib/confirmAction';
import { getErrorMessage } from '@/lib/errorMessages';
import { spacing } from '@/theme';

type ActionTab = 'invite' | 'claim' | 'dependent';

function relationName(relation: PatientRelative, t: TFunction): string {
  return relation.relativeName ?? t('relatives.unknownName');
}

function scopeNames(relation: PatientRelative, t: TFunction): string {
  return relation.scopes.map((scope) => t(`relatives.scope_${scope}`)).join(', ');
}

export default function PatientRelationsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [actionTab, setActionTab] = useState<ActionTab>('invite');
  const relations = usePatientRelations();
  const createInvitation = useCreateRelativeInvitation();
  const claimInvitation = useClaimRelativeInvitation();
  const approve = useApproveRelative();
  const reject = useRejectRelative();
  const revoke = useRevokeRelative();
  const createDependent = useCreateDependent();
  const [createdInvitation, setCreatedInvitation] = useState<RelativeInvitationResponse | null>(
    null,
  );
  const items = relations.data?.items ?? [];
  const pending = items.filter((relation) => relation.status === 'pending');
  const active = items.filter((relation) => relation.status === 'active');
  const archived = items.filter(
    (relation) => relation.status === 'expired' || relation.status === 'revoked',
  );

  const confirmRevoke = (relation: PatientRelative): void => {
    confirmAction({
      title: t('relatives.revokeTitle'),
      message: t('relatives.revokeConfirm', { name: relationName(relation, t) }),
      cancelLabel: t('common.cancel'),
      confirmLabel: t('relatives.revokeButton'),
      destructive: true,
      onConfirm: () => revoke.mutate(relation.id),
    });
  };

  const renderRelation = (relation: PatientRelative, mode: 'pending' | 'active' | 'archived') => (
    <Card key={relation.id}>
      <View style={styles.relationHeader}>
        <Text variant="subtitle" bold tone="brand" style={styles.relationName}>
          {relationName(relation, t)}
        </Text>
        <Text variant="caption" tone="secondary">
          {t(`relatives.status_${relation.status}`)}
        </Text>
      </View>
      <Text variant="caption" tone="secondary">
        {t(`relatives.relation_${relation.relationType}`)}
      </Text>
      <Text variant="caption" tone="secondary">
        {t('relatives.scopesSummary', { scopes: scopeNames(relation, t) })}
      </Text>
      {relation.expiresAt ? (
        <Text variant="caption" tone="secondary">
          {t('relatives.accessExpires', { date: relation.expiresAt.slice(0, 10) })}
        </Text>
      ) : null}
      {mode === 'pending' ? (
        <View style={styles.actions}>
          <Button
            label={t('relatives.approveButton')}
            onPress={() => approve.mutate(relation.id)}
            loading={approve.isPending && approve.variables === relation.id}
          />
          <Button
            label={t('relatives.rejectButton')}
            variant="dangerOutline"
            onPress={() => reject.mutate(relation.id)}
            loading={reject.isPending && reject.variables === relation.id}
          />
        </View>
      ) : mode === 'active' ? (
        <Button
          label={t('relatives.revokeButton')}
          variant="dangerOutline"
          onPress={() => confirmRevoke(relation)}
          loading={revoke.isPending && revoke.variables === relation.id}
        />
      ) : null}
    </Card>
  );

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar title={t('relatives.title')} onBack={() => router.back()} />

      <Text variant="caption" tone="secondary">
        {t('relatives.privacyNote')}
      </Text>

      {approve.isError || reject.isError || revoke.isError ? (
        <Text variant="caption" tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(approve.error ?? reject.error ?? revoke.error, t)}
        </Text>
      ) : null}

      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('relatives.pendingHeading')}
      </Text>
      <QueryState
        isLoading={relations.isLoading}
        isError={relations.isError}
        error={relations.error}
        isEmpty={pending.length === 0}
        onRetry={() => void relations.refetch()}
        emptyTitle={t('relatives.pendingEmptyTitle')}
        emptyDescription={t('relatives.pendingEmptyText')}
      >
        {pending.map((relation) => renderRelation(relation, 'pending'))}
      </QueryState>

      <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
        {t('relatives.activeHeading')}
      </Text>
      {active.length ? (
        active.map((relation) => renderRelation(relation, 'active'))
      ) : (
        <Text variant="caption" tone="secondary">
          {t('relatives.activeEmptyText')}
        </Text>
      )}

      {archived.length ? (
        <>
          <Text variant="subtitle" bold tone="brand" accessibilityRole="header">
            {t('relatives.historyHeading')}
          </Text>
          {archived.map((relation) => renderRelation(relation, 'archived'))}
        </>
      ) : null}

      {createInvitation.data || createdInvitation ? (
        <Card>
          <Text variant="subtitle" bold tone="brand">
            {t('relatives.inviteCreatedHeading')}
          </Text>
          <Text variant="title" bold accessibilityLabel={t('relatives.inviteCodeLabel')}>
            {createdInvitation?.code ?? createInvitation.data?.code}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('relatives.codeExpires', {
              date: (createdInvitation ?? createInvitation.data)?.codeExpiresAt.slice(0, 10),
            })}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('relatives.accessExpires', {
              date: (createdInvitation ?? createInvitation.data)?.accessExpiresAt.slice(0, 10),
            })}
          </Text>
        </Card>
      ) : null}

      <SegmentedControl
        value={actionTab}
        onChange={setActionTab}
        compact
        options={[
          { key: 'invite', label: t('relatives.actionInviteTab') },
          { key: 'claim', label: t('relatives.actionClaimTab') },
          { key: 'dependent', label: t('relatives.actionDependentTab') },
        ]}
      />

      {actionTab === 'invite' ? (
        <RelativeInvitationForm
          onSubmit={(input) => {
            createInvitation.mutate(input, { onSuccess: setCreatedInvitation });
          }}
          loading={createInvitation.isPending}
          error={createInvitation.error}
        />
      ) : null}

      {actionTab === 'claim' ? (
        <>
          <InvitationClaimForm
            onSubmit={(code) => claimInvitation.mutate(code)}
            loading={claimInvitation.isPending}
            error={claimInvitation.error}
          />
          {claimInvitation.isSuccess ? (
            <Text variant="caption" tone="success">
              {t('relatives.claimPendingMessage')}
            </Text>
          ) : null}
        </>
      ) : null}

      {actionTab === 'dependent' ? (
        <>
          <DependentPatientForm
            onSubmit={(input) => createDependent.mutate(input)}
            loading={createDependent.isPending}
            error={createDependent.error}
          />
          {createDependent.isSuccess ? (
            <Text variant="caption" tone="success">
              {t('relatives.dependentCreatedMessage')}
            </Text>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  relationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  relationName: { flex: 1 },
  actions: { gap: spacing.xs },
});
