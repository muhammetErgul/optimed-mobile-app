"use strict";
// In-memory session token only (never persisted to localStorage / sessionStorage).
let accessToken = null;
function byId(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Missing element: ${id}`);
    return el;
}
function apiBase() {
    return byId('api-url').value.trim().replace(/\/$/, '');
}
async function callApi(path, init = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (accessToken)
        headers.Authorization = `Bearer ${accessToken}`;
    const res = await fetch(`${apiBase()}${path}`, { ...init, headers });
    if (!res.ok)
        throw new Error(`HTTP ${res.status}`);
    return res.status === 204 ? { ok: true } : res.json();
}
function printJson(outputId, data) {
    byId(outputId).textContent = JSON.stringify(data, null, 2);
}
function bindTabs() {
    const tabs = document.querySelectorAll('.tab');
    const panels = document.querySelectorAll('.panel');
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            tabs.forEach((btn) => btn.classList.toggle('active', btn === tab));
            panels.forEach((panel) => panel.classList.toggle('hidden', panel.id !== `tab-${target}`));
        });
    });
}
function bindActions() {
    const statusEl = byId('auth-status');
    byId('btn-otp-req').addEventListener('click', () => {
        const phone = byId('auth-phone').value.trim();
        void callApi('/v1/auth/otp/request', {
            method: 'POST',
            body: JSON.stringify({ phone }),
        })
            .then(() => {
            statusEl.textContent = 'OTP gönderildi';
        })
            .catch((err) => {
            statusEl.textContent = err instanceof Error ? err.message : 'Hata';
        });
    });
    byId('btn-otp-verify').addEventListener('click', () => {
        const phone = byId('auth-phone').value.trim();
        const code = byId('auth-code').value.trim();
        void callApi('/v1/auth/otp/verify', {
            method: 'POST',
            body: JSON.stringify({ phone, code }),
        })
            .then((data) => {
            const token = data.accessToken ?? null;
            accessToken = token;
            statusEl.textContent = token ? 'Oturum açık (bellekte)' : 'Giriş başarısız';
        })
            .catch((err) => {
            statusEl.textContent = err instanceof Error ? err.message : 'Giriş hatası';
        });
    });
    byId('btn-campaigns-load').addEventListener('click', () => {
        void callApi('/v1/admin/campaigns?page=1&pageSize=50')
            .then((data) => printJson('out-campaigns', data))
            .catch((err) => printJson('out-campaigns', { error: String(err) }));
    });
    byId('btn-orgs-load').addEventListener('click', () => {
        void callApi('/v1/admin/organizations?page=1&pageSize=50')
            .then((data) => printJson('out-orgs', data))
            .catch((err) => printJson('out-orgs', { error: String(err) }));
    });
    byId('btn-org-csv').addEventListener('click', () => {
        const orgId = byId('org-id').value.trim();
        const csvText = byId('org-csv').value;
        void callApi(`/v1/admin/organizations/${encodeURIComponent(orgId)}/members/import-csv`, {
            method: 'POST',
            body: JSON.stringify({ csvText }),
        })
            .then((data) => printJson('out-orgs', data))
            .catch((err) => printJson('out-orgs', { error: String(err) }));
    });
    byId('btn-org-report').addEventListener('click', () => {
        const orgId = byId('org-id').value.trim();
        void callApi(`/v1/admin/organizations/${encodeURIComponent(orgId)}/reports`)
            .then((data) => printJson('out-orgs', data))
            .catch((err) => printJson('out-orgs', { error: String(err) }));
    });
    byId('btn-cms-sync').addEventListener('click', () => {
        void callApi('/v1/admin/marketing/cms-sync', { method: 'POST', body: JSON.stringify({}) })
            .then((data) => printJson('out-content', data))
            .catch((err) => printJson('out-content', { error: String(err) }));
    });
    byId('btn-content-load').addEventListener('click', () => {
        void callApi('/v1/admin/content/posts?page=1&pageSize=50')
            .then((data) => printJson('out-content', data))
            .catch((err) => printJson('out-content', { error: String(err) }));
    });
    byId('btn-marketing-load').addEventListener('click', () => {
        void callApi('/v1/admin/marketing/summary')
            .then((data) => printJson('out-marketing', data))
            .catch((err) => printJson('out-marketing', { error: String(err) }));
    });
}
bindTabs();
bindActions();
