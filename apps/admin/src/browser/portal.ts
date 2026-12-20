// In-memory session token only (never persisted to localStorage / sessionStorage).
let accessToken: string | null = null;

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: ${id}`);
  return el as T;
}

function apiBase(): string {
  return byId<HTMLInputElement>('api-url').value.trim().replace(/\/$/, '');
}

async function callApi(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${apiBase()}${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.status === 204 ? { ok: true } : res.json();
}

function printJson(outputId: string, data: unknown): void {
  byId<HTMLElement>(outputId).textContent = JSON.stringify(data, null, 2);
}

function bindTabs(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('.tab');
  const panels = document.querySelectorAll<HTMLElement>('.panel');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach((btn) => btn.classList.toggle('active', btn === tab));
      panels.forEach((panel) => panel.classList.toggle('hidden', panel.id !== `tab-${target}`));
    });
  });
}

function bindActions(): void {
  const statusEl = byId<HTMLElement>('auth-status');

  byId('btn-otp-req').addEventListener('click', () => {
    const phone = byId<HTMLInputElement>('auth-phone').value.trim();
    void callApi('/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    })
      .then(() => {
        statusEl.textContent = 'OTP gönderildi';
      })
      .catch((err: unknown) => {
        statusEl.textContent = err instanceof Error ? err.message : 'Hata';
      });
  });

  byId('btn-otp-verify').addEventListener('click', () => {
    const phone = byId<HTMLInputElement>('auth-phone').value.trim();
    const code = byId<HTMLInputElement>('auth-code').value.trim();
    void callApi('/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    })
      .then((data) => {
        const token = (data as { accessToken?: string }).accessToken ?? null;
        accessToken = token;
        statusEl.textContent = token ? 'Oturum açık (bellekte)' : 'Giriş başarısız';
      })
      .catch((err: unknown) => {
        statusEl.textContent = err instanceof Error ? err.message : 'Giriş hatası';
      });
  });

  byId('btn-campaigns-load').addEventListener('click', () => {
    void callApi('/v1/admin/campaigns?page=1&pageSize=50')
      .then((data) => printJson('out-campaigns', data))
      .catch((err: unknown) => printJson('out-campaigns', { error: String(err) }));
  });

  byId('btn-orgs-load').addEventListener('click', () => {
    void callApi('/v1/admin/organizations?page=1&pageSize=50')
      .then((data) => printJson('out-orgs', data))
      .catch((err: unknown) => printJson('out-orgs', { error: String(err) }));
  });

  byId('btn-org-csv').addEventListener('click', () => {
    const orgId = byId<HTMLInputElement>('org-id').value.trim();
    const csvText = byId<HTMLTextAreaElement>('org-csv').value;
    void callApi(`/v1/admin/organizations/${encodeURIComponent(orgId)}/members/import-csv`, {
      method: 'POST',
      body: JSON.stringify({ csvText }),
    })
      .then((data) => printJson('out-orgs', data))
      .catch((err: unknown) => printJson('out-orgs', { error: String(err) }));
  });

  byId('btn-org-report').addEventListener('click', () => {
    const orgId = byId<HTMLInputElement>('org-id').value.trim();
    void callApi(`/v1/admin/organizations/${encodeURIComponent(orgId)}/reports`)
      .then((data) => printJson('out-orgs', data))
      .catch((err: unknown) => printJson('out-orgs', { error: String(err) }));
  });

  byId('btn-cms-sync').addEventListener('click', () => {
    void callApi('/v1/admin/marketing/cms-sync', { method: 'POST', body: JSON.stringify({}) })
      .then((data) => printJson('out-content', data))
      .catch((err: unknown) => printJson('out-content', { error: String(err) }));
  });

  byId('btn-content-load').addEventListener('click', () => {
    void callApi('/v1/admin/content/posts?page=1&pageSize=50')
      .then((data) => printJson('out-content', data))
      .catch((err: unknown) => printJson('out-content', { error: String(err) }));
  });

  byId('btn-marketing-load').addEventListener('click', () => {
    void callApi('/v1/admin/marketing/summary')
      .then((data) => printJson('out-marketing', data))
      .catch((err: unknown) => printJson('out-marketing', { error: String(err) }));
  });
}

bindTabs();
bindActions();
