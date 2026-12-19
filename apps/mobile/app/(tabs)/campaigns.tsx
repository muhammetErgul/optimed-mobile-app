import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PageTopBar } from '@/components/PageTopBar';
import { QueryState } from '@/components/QueryState';
import { Screen } from '@/components/ui';
import { CampaignCard } from '@/features/campaigns/CampaignCard';
import { OrderQuotePreview } from '@/features/campaigns/OrderQuotePreview';
import { useActiveCampaigns } from '@/features/campaigns/useCampaigns';
import { OrganizationPortalBanner } from '@/features/organizations/OrganizationPortalBanner';
import { useHospitalStore } from '@/store/hospitalStore';

export default function CampaignsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const hospitalId = useHospitalStore((state) => state.selectedId);
  const query = useActiveCampaigns(hospitalId);
  const items = query.data?.items ?? [];

  return (
    <Screen showBrandHeader={false}>
      <PageTopBar
        title={t('features.campaignsTitle')}
        actionIcon="receipt-outline"
        actionLabel={t('payments.openHistoryButton')}
        onAction={() => router.push('/payments')}
      />

      <OrganizationPortalBanner />

      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        isEmpty={items.length === 0}
        onRetry={() => void query.refetch()}
        emptyTitle={t('home.campaignsEmptyTitle')}
        emptyDescription={t('home.campaignsEmptyText')}
      >
        {items.map((campaign) => (
          <CampaignCard key={campaign.id} campaign={campaign} />
        ))}
      </QueryState>

      <OrderQuotePreview />
    </Screen>
  );
}
