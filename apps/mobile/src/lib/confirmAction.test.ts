import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmAction, useConfirmDialogStore } from './confirmAction';

test('confirmAction opens dialog with expected options', () => {
  useConfirmDialogStore.setState({ active: null });
  confirmAction({
    title: 'Çıkış Yap',
    message: 'Emin misiniz?',
    cancelLabel: 'Vazgeç',
    confirmLabel: 'Çıkış Yap',
    destructive: true,
    onConfirm: () => undefined,
  });

  const active = useConfirmDialogStore.getState().active;
  assert.ok(active);
  assert.equal(active.title, 'Çıkış Yap');
  assert.equal(active.destructive, true);
  useConfirmDialogStore.getState().close();
});

test('close clears active dialog without invoking onConfirm', () => {
  let called = 0;
  confirmAction({
    title: 'İptal Et',
    message: 'Randevuyu iptal et?',
    cancelLabel: 'Vazgeç',
    confirmLabel: 'İptal Et',
    onConfirm: () => {
      called += 1;
    },
  });

  useConfirmDialogStore.getState().close();
  assert.equal(useConfirmDialogStore.getState().active, null);
  assert.equal(called, 0);
});

test('confirm clears state before invoking onConfirm exactly once', () => {
  let called = 0;
  let stateDuringCallback: unknown = 'unset';

  confirmAction({
    title: 'Onayla',
    message: 'Devam edilsin mi?',
    cancelLabel: 'Vazgeç',
    confirmLabel: 'Evet',
    onConfirm: () => {
      stateDuringCallback = useConfirmDialogStore.getState().active;
      called += 1;
    },
  });

  useConfirmDialogStore.getState().confirm();
  useConfirmDialogStore.getState().confirm();

  assert.equal(stateDuringCallback, null);
  assert.equal(useConfirmDialogStore.getState().active, null);
  assert.equal(called, 1);
});
