import { useState } from 'react';
import { Switch, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ConsentTypeName } from '@optimed/shared';
import { QueryState } from '@/components/QueryState';
import { Badge, Button, Card, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/errorMessages';
import { fetchConsentDocuments } from '@/services/consentService';
import { MIN_TOUCH_TARGET, spacing, useTheme } from '@/theme';
import { CONSENT_QUERY_KEYS, useSubmitConsents } from './useConsents';

export function ConsentForm() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const documents = useQuery({
    queryKey: CONSENT_QUERY_KEYS.documents,
    queryFn: fetchConsentDocuments,
  });
  const submit = useSubmitConsents();
  const [accepted, setAccepted] = useState<Partial<Record<ConsentTypeName, boolean>>>({});

  const toggle = (type: ConsentTypeName, value: boolean): void => {
    setAccepted((current) => ({ ...current, [type]: value }));
  };

  const allRequiredAccepted = (documents.data ?? [])
    .filter((d) => d.required)
    .every((d) => accepted[d.type]);

  const onSubmit = (): void => {
    const decisions = (documents.data ?? [])
      .filter((document) => accepted[document.type])
      .map((document) => ({ type: document.type, version: document.version }));
    submit.mutate(decisions);
  };

  return (
    <QueryState
      isLoading={documents.isLoading}
      isError={documents.isError}
      error={documents.error}
      isEmpty={(documents.data?.length ?? 0) === 0}
      onRetry={() => void documents.refetch()}
      emptyTitle={t('state.errorTitle')}
    >
      {documents.data?.map((document) => {
        const label = t(document.required ? 'consent.acceptRequired' : 'consent.allowOptional', {
          title: document.title,
        });
        return (
          <Card key={document.type}>
            <Badge
              label={t(document.required ? 'common.required' : 'common.optional')}
              tone={document.required ? 'warning' : 'neutral'}
            />
            <Text bold>{document.title}</Text>
            <Text tone="secondary">{document.text}</Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                minHeight: MIN_TOUCH_TARGET,
              }}
            >
              <Switch
                accessibilityLabel={label}
                value={accepted[document.type] ?? false}
                onValueChange={(value) => toggle(document.type, value)}
                thumbColor={colors.surface}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
              <Text style={{ flex: 1 }}>{label}</Text>
            </View>
          </Card>
        );
      })}
      {!allRequiredAccepted && documents.data ? (
        <Text variant="caption" tone="secondary">
          {t('consent.mustAcceptRequired')}
        </Text>
      ) : null}
      {submit.isError ? (
        <Text tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(submit.error, t)}
        </Text>
      ) : null}
      <Button
        label={t('consent.submit')}
        onPress={onSubmit}
        disabled={!allRequiredAccepted}
        loading={submit.isPending}
      />
    </QueryState>
  );
}
