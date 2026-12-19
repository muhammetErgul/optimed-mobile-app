import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import {
  HBYS_CLIENT,
  type HbysClient,
  type HbysPostPaymentInput,
} from '../integrations/hbys/hbys.client';

export type HbysPaymentJobStatus = 'queued' | 'retrying' | 'succeeded' | 'failed';

export interface HbysPaymentJobSnapshot {
  paymentId: string;
  orderId: string;
  status: HbysPaymentJobStatus;
  attempts: number;
  maxAttempts: number;
  hbysReceiptId: string | null;
  lastError: string | null;
}

interface InternalHbysPaymentJob extends HbysPaymentJobSnapshot {
  payload: HbysPostPaymentInput;
  timer: NodeJS.Timeout | null;
}

const DEFAULT_MAX_ATTEMPTS = 4;
const DEFAULT_BASE_DELAY_MS = 150;

/**
 * Asynchronous, idempotent, exponential-backoff retry queue that notifies HBYS
 * (`HbysClient.postPayment`) once a payment transitions to `succeeded`.
 * Never logs PII or financial card fields — only internal UUIDs and attempt counters.
 */
@Injectable()
export class HbysPaymentQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(HbysPaymentQueueService.name);
  private readonly jobs = new Map<string, InternalHbysPaymentJob>();
  private maxAttempts = DEFAULT_MAX_ATTEMPTS;
  private baseDelayMs = DEFAULT_BASE_DELAY_MS;

  constructor(@Inject(HBYS_CLIENT) private readonly hbys: HbysClient) {}

  configureForTests(options: { maxAttempts?: number; baseDelayMs?: number }): void {
    if (options.maxAttempts !== undefined) {
      this.maxAttempts = options.maxAttempts;
    }
    if (options.baseDelayMs !== undefined) {
      this.baseDelayMs = options.baseDelayMs;
    }
  }

  enqueue(input: HbysPostPaymentInput): HbysPaymentJobSnapshot {
    const existing = this.jobs.get(input.paymentId);
    if (
      existing &&
      (existing.status === 'succeeded' ||
        existing.status === 'queued' ||
        existing.status === 'retrying')
    ) {
      return this.toSnapshot(existing);
    }

    const job: InternalHbysPaymentJob = {
      paymentId: input.paymentId,
      orderId: input.orderId,
      payload: input,
      status: 'queued',
      attempts: 0,
      maxAttempts: this.maxAttempts,
      hbysReceiptId: null,
      lastError: null,
      timer: null,
    };

    this.jobs.set(input.paymentId, job);
    this.scheduleAttempt(job, 0);
    return this.toSnapshot(job);
  }

  getJob(paymentId: string): HbysPaymentJobSnapshot | null {
    const job = this.jobs.get(paymentId);
    return job ? this.toSnapshot(job) : null;
  }

  async waitForIdle(timeoutMs = 5000): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const hasPending = [...this.jobs.values()].some(
        (job) => job.status === 'queued' || job.status === 'retrying',
      );
      if (!hasPending) return;
      await new Promise<void>((resolve) => setTimeout(resolve, 15));
    }
  }

  onModuleDestroy(): void {
    for (const job of this.jobs.values()) {
      if (job.timer) {
        clearTimeout(job.timer);
        job.timer = null;
      }
    }
  }

  private scheduleAttempt(job: InternalHbysPaymentJob, delayMs: number): void {
    if (job.timer) {
      clearTimeout(job.timer);
    }
    job.timer = setTimeout(() => {
      job.timer = null;
      void this.runAttempt(job);
    }, delayMs);
    job.timer.unref?.();
  }

  private async runAttempt(job: InternalHbysPaymentJob): Promise<void> {
    if (job.status === 'succeeded') return;

    job.attempts += 1;
    try {
      const result = await this.hbys.postPayment(job.payload);
      job.status = 'succeeded';
      job.hbysReceiptId = result.hbysReceiptId;
      job.lastError = null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown HBYS postPayment error';
      job.lastError = message;

      if (job.attempts < job.maxAttempts) {
        job.status = 'retrying';
        const backoffMs = this.baseDelayMs * Math.pow(2, job.attempts - 1);
        this.logger.warn(
          `HBYS postPayment transient failure for payment=${job.paymentId} (attempt ${job.attempts}/${job.maxAttempts}); retrying in ${backoffMs}ms`,
        );
        this.scheduleAttempt(job, backoffMs);
      } else {
        job.status = 'failed';
        this.logger.error(
          `HBYS postPayment exhausted retries for payment=${job.paymentId} after ${job.attempts} attempts`,
        );
      }
    }
  }

  private toSnapshot(job: InternalHbysPaymentJob): HbysPaymentJobSnapshot {
    return {
      paymentId: job.paymentId,
      orderId: job.orderId,
      status: job.status,
      attempts: job.attempts,
      maxAttempts: job.maxAttempts,
      hbysReceiptId: job.hbysReceiptId,
      lastError: job.lastError,
    };
  }
}
