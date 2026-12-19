import { create } from 'zustand';
import type { QuoteCartItem } from '@optimed/shared';

interface CheckoutDraftState {
  hospitalId: string | null;
  hospitalCode: string | null;
  items: readonly QuoteCartItem[];
  setDraft: (draft: {
    hospitalId: string | null;
    hospitalCode: string | null;
    items: readonly QuoteCartItem[];
  }) => void;
}

const DEFAULT_CHECKOUT_ITEMS: readonly QuoteCartItem[] = [
  {
    serviceCode: 'CHK-FULL',
    title: 'Kapsamlı Check-Up Paketi',
    departmentSlug: 'dahiliye',
    unitPrice: 4000,
    quantity: 1,
  },
];

/**
 * Ephemeral in-memory checkout cart selection passed from Campaigns/OrderQuotePreview
 * to `/payments/checkout`. Contains zero PII or card fields.
 */
export const useCheckoutDraftStore = create<CheckoutDraftState>((set) => ({
  hospitalId: null,
  hospitalCode: null,
  items: DEFAULT_CHECKOUT_ITEMS,
  setDraft: (draft) =>
    set({
      hospitalId: draft.hospitalId,
      hospitalCode: draft.hospitalCode,
      items: draft.items.length > 0 ? draft.items : DEFAULT_CHECKOUT_ITEMS,
    }),
}));
