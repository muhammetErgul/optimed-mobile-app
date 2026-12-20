import { create } from 'zustand';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface ConfirmDialogState {
  active: ConfirmDialogOptions | null;
  open: (options: ConfirmDialogOptions) => void;
  close: () => void;
  confirm: () => void;
}

export const useConfirmDialogStore = create<ConfirmDialogState>((set, get) => ({
  active: null,
  open: (options) => set({ active: options }),
  close: () => set({ active: null }),
  confirm: () => {
    const callback = get().active?.onConfirm;
    set({ active: null });
    if (callback) {
      callback();
    }
  },
}));

/** Opens a cross-platform confirmation dialog (works on Web, iOS, and Android). */
export function confirmAction(options: ConfirmDialogOptions): void {
  useConfirmDialogStore.getState().open(options);
}
