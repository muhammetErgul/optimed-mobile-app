import type {
  CampaignItem,
  CmsSyncResponse,
  ContentPostItem,
  CreateCampaignInput,
  CreateContentPostInput,
  CreateOrganizationInput,
  ImportOrganizationCsvResponse,
  MarketingSummaryResponse,
  OrganizationAggregateReport,
  OrganizationItem,
  Paginated,
  TokenResponse,
} from '@optimed/shared';

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export class AdminApiClient {
  private accessToken: string | null = null;

  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: FetchLike = fetch,
  ) {}

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  async requestOtp(phone: string): Promise<{ expiresInSeconds: number }> {
    return this.request('/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  }

  async verifyOtp(phone: string, code: string): Promise<TokenResponse> {
    const tokens = await this.request<TokenResponse>('/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
    this.accessToken = tokens.accessToken;
    return tokens;
  }

  listCampaigns(): Promise<Paginated<CampaignItem>> {
    return this.request('/v1/admin/campaigns?page=1&pageSize=50');
  }

  createCampaign(input: CreateCampaignInput): Promise<CampaignItem> {
    return this.request('/v1/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  notifyCampaign(id: string): Promise<unknown> {
    return this.request(`/v1/admin/campaigns/${encodeURIComponent(id)}/notify`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  listOrganizations(): Promise<Paginated<OrganizationItem>> {
    return this.request('/v1/admin/organizations?page=1&pageSize=50');
  }

  createOrganization(input: CreateOrganizationInput): Promise<OrganizationItem> {
    return this.request('/v1/admin/organizations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  importOrganizationCsv(
    organizationId: string,
    csvText: string,
  ): Promise<ImportOrganizationCsvResponse> {
    return this.request(
      `/v1/admin/organizations/${encodeURIComponent(organizationId)}/members/import-csv`,
      {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      },
    );
  }

  getOrganizationReport(organizationId: string): Promise<OrganizationAggregateReport> {
    return this.request(`/v1/admin/organizations/${encodeURIComponent(organizationId)}/reports`);
  }

  listAdminContent(): Promise<Paginated<ContentPostItem>> {
    return this.request('/v1/admin/content/posts?page=1&pageSize=50');
  }

  createAdminContent(input: CreateContentPostInput): Promise<ContentPostItem> {
    return this.request('/v1/admin/content/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  syncCms(): Promise<CmsSyncResponse> {
    return this.request('/v1/admin/marketing/cms-sync', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  getMarketingSummary(): Promise<MarketingSummaryResponse> {
    return this.request('/v1/admin/marketing/summary');
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const normalizedBase = this.baseUrl.replace(/\/$/, '');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    const response = await this.fetchFn(`${normalizedBase}${path}`, {
      ...init,
      headers,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (${path})`);
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }
}
