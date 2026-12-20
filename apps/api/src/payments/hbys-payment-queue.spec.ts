import type { HbysClient, HbysPostPaymentInput } from '../integrations/hbys/hbys.client';
import { HbysPaymentQueueService } from './hbys-payment-queue.service';

const SAMPLE_PAYLOAD: HbysPostPaymentInput = {
  hbysPatientId: 'hbys-pat-1234567890abcdef',
  orderId: '00000000-0000-4000-8000-000000000101',
  paymentId: '00000000-0000-4000-8000-000000000202',
  provider: 'mock',
  providerReference: 'mock_pay_abcdef123456',
  amount: 1250,
  currency: 'TRY',
  paidAt: '2026-12-13T10:00:00.000Z',
};

function createStubHbys(postPayment: HbysClient['postPayment']): HbysClient {
  const unimplemented = (): Promise<never> => Promise.reject(new Error('Not used in test'));
  return {
    listHospitals: unimplemented,
    listDepartments: unimplemented,
    listDoctors: unimplemented,
    listAvailableSlots: unimplemented,
    matchPatient: unimplemented,
    createAppointment: unimplemented,
    cancelAppointment: unimplemented,
    listResults: unimplemented,
    getResultDocument: unimplemented,
    getPacsViewerUrl: unimplemented,
    listPrescriptions: unimplemented,
    postPayment,
    submitDoctorNote: unimplemented,
  };
}

describe('HbysPaymentQueueService', () => {
  it('succeeds on first attempt and deduplicates duplicate enqueue calls', async () => {
    const postPayment = jest.fn().mockResolvedValue({ hbysReceiptId: 'HBYS-TAH-001' });
    const queue = new HbysPaymentQueueService(createStubHbys(postPayment));
    queue.configureForTests({ maxAttempts: 3, baseDelayMs: 5 });

    queue.enqueue(SAMPLE_PAYLOAD);
    queue.enqueue(SAMPLE_PAYLOAD);
    await queue.waitForIdle();

    expect(postPayment).toHaveBeenCalledTimes(1);
    const snapshot = queue.getJob(SAMPLE_PAYLOAD.paymentId);
    expect(snapshot).toMatchObject({
      status: 'succeeded',
      attempts: 1,
      hbysReceiptId: 'HBYS-TAH-001',
      lastError: null,
    });
    queue.onModuleDestroy();
  });

  it('retries with exponential backoff after transient HBYS errors and recovers', async () => {
    let calls = 0;
    const postPayment = jest.fn().mockImplementation(() => {
      calls += 1;
      if (calls < 3) {
        return Promise.reject(new Error('Transient HBYS timeout'));
      }
      return Promise.resolve({ hbysReceiptId: 'HBYS-TAH-RECOVERED' });
    });

    const queue = new HbysPaymentQueueService(createStubHbys(postPayment));
    queue.configureForTests({ maxAttempts: 4, baseDelayMs: 5 });

    queue.enqueue(SAMPLE_PAYLOAD);
    await queue.waitForIdle();

    expect(postPayment).toHaveBeenCalledTimes(3);
    expect(queue.getJob(SAMPLE_PAYLOAD.paymentId)).toMatchObject({
      status: 'succeeded',
      attempts: 3,
      hbysReceiptId: 'HBYS-TAH-RECOVERED',
      lastError: null,
    });
    queue.onModuleDestroy();
  });

  it('caps attempts at maxAttempts and marks job as failed when HBYS stays down', async () => {
    const postPayment = jest.fn().mockRejectedValue(new Error('HBYS connection refused'));
    const queue = new HbysPaymentQueueService(createStubHbys(postPayment));
    queue.configureForTests({ maxAttempts: 3, baseDelayMs: 5 });

    queue.enqueue(SAMPLE_PAYLOAD);
    await queue.waitForIdle();

    expect(postPayment).toHaveBeenCalledTimes(3);
    expect(queue.getJob(SAMPLE_PAYLOAD.paymentId)).toMatchObject({
      status: 'failed',
      attempts: 3,
      hbysReceiptId: null,
      lastError: 'HBYS connection refused',
    });
    queue.onModuleDestroy();
  });
});
