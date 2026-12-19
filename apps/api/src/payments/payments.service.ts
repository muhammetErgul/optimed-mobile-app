import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  appliedDiscountSchema,
  completeThreeDSecureSchema,
  createOrderSchema,
  initiatePaymentSchema,
  orderLineItemSchema,
  paymentWebhookPayloadSchema,
  refundPaymentSchema,
  type CompleteThreeDSecureInput,
  type CreateOrderInput,
  type InitiatePaymentInput,
  type InitiatePaymentResponse,
  type ListOrdersQuery,
  type OrderDetail,
  type OrderLineItem,
  type Paginated,
  type PaymentRecord,
  type PaymentWebhookPayload,
  type RefundPaymentInput,
} from '@optimed/shared';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { CampaignsService } from '../campaigns/campaigns.service';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../integrations/payment/payment.provider';
import { PrismaService } from '../prisma/prisma.service';
import { HbysPaymentQueueService } from './hbys-payment-queue.service';

const ORDER_INCLUDE = {
  payments: {
    orderBy: { createdAt: 'desc' as const },
  },
} as const;

type OrderWithPayments = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;
type PaymentRow = OrderWithPayments['payments'][number];

const storedItemsSchema = z.array(orderLineItemSchema);
const storedAppliedDiscountsSchema = z.array(appliedDiscountSchema);

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly campaigns: CampaignsService,
    @Inject(PAYMENT_PROVIDER) private readonly paymentProvider: PaymentProvider,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
    private readonly hbysQueue: HbysPaymentQueueService,
  ) {}

  async createOrder(
    userId: string,
    rawInput: CreateOrderInput,
    headerIdempotencyKey?: string,
  ): Promise<{ patientId: string; order: OrderDetail; replayed: boolean }> {
    const input = createOrderSchema.parse(rawInput);
    const patient = await this.prisma.patient.findFirst({
      where: { userId, deletedAt: null },
    });
    if (!patient) {
      throw new NotFoundException({
        code: ERROR_CODES.PROFILE_NOT_FOUND,
        message: 'Sipariş ve ödeme işleminden önce hasta profilinizi tamamlayın.',
      });
    }

    const idempotencyKey = headerIdempotencyKey?.trim() || input.idempotencyKey;
    if (idempotencyKey) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey },
        include: ORDER_INCLUDE,
      });
      if (existing) {
        if (existing.userId !== userId) {
          throw new ConflictException({
            code: ERROR_CODES.PAYMENT_INVALID_STATE,
            message: 'İstek anahtarı başka bir işlemle çakıştı.',
          });
        }
        return {
          patientId: existing.patientId,
          order: this.toOrderDetail(existing),
          replayed: true,
        };
      }
    }

    if (input.appointmentId) {
      const appointment = await this.prisma.appointment.findFirst({
        where: { id: input.appointmentId, patientId: patient.id, deletedAt: null },
        select: { id: true },
      });
      if (!appointment) {
        throw new NotFoundException({
          code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
          message: 'Sipariş ile ilişkilendirilecek randevu bulunamadı.',
        });
      }
    }

    const [quote, verifiedMemberships] = await Promise.all([
      this.campaigns.calculateQuote(userId, {
        hospitalId: input.hospitalId,
        hospitalCode: input.hospitalCode,
        channel: input.channel,
        items: input.items,
      }),
      this.prisma.organizationMember.findMany({
        where: { userId, status: 'verified', organization: { isActive: true, deletedAt: null } },
        orderBy: { verifiedAt: 'desc' },
        select: { organizationId: true },
      }),
    ]);

    const appliedCampaignIds = quote.appliedDiscounts.map((d) => d.campaignId);
    let organizationId: string | null = verifiedMemberships[0]?.organizationId ?? null;
    if (appliedCampaignIds.length > 0) {
      const orgCampaign = await this.prisma.campaign.findFirst({
        where: {
          id: { in: appliedCampaignIds },
          organizationId: { not: null },
        },
        select: { organizationId: true },
      });
      if (orgCampaign?.organizationId) {
        organizationId = orgCampaign.organizationId;
      }
    }

    const lineItems: OrderLineItem[] = input.items.map((item) => ({
      ...item,
      lineTotal: roundMoney(item.unitPrice * item.quantity),
    }));

    const created = await this.prisma.order.create({
      data: {
        userId,
        patientId: patient.id,
        organizationId,
        appointmentId: input.appointmentId ?? null,
        status: 'pending',
        currency: 'TRY',
        subtotal: quote.subtotal,
        discountTotal: quote.discountTotal,
        total: quote.total,
        items: lineItems as unknown as Prisma.InputJsonArray,
        appliedDiscounts: quote.appliedDiscounts as unknown as Prisma.InputJsonArray,
        idempotencyKey: idempotencyKey ?? null,
      },
      include: ORDER_INCLUDE,
    });

    return {
      patientId: patient.id,
      order: this.toOrderDetail(created),
      replayed: false,
    };
  }

  async listOrders(
    userId: string,
    query: ListOrdersQuery,
  ): Promise<{ patientId?: string; result: Paginated<OrderDetail> }> {
    const patient = await this.prisma.patient.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true },
    });

    const where: Prisma.OrderWhereInput = { userId };
    const [total, rows] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      patientId: patient?.id,
      result: {
        items: rows.map((row) => this.toOrderDetail(row)),
        page: query.page,
        pageSize: query.pageSize,
        total,
      },
    };
  }

  async getOrder(
    userId: string,
    orderId: string,
  ): Promise<{ patientId: string; order: OrderDetail }> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: ORDER_INCLUDE,
    });
    if (!order) {
      throw new NotFoundException({
        code: ERROR_CODES.ORDER_NOT_FOUND,
        message: 'Sipariş bulunamadı.',
      });
    }
    return { patientId: order.patientId, order: this.toOrderDetail(order) };
  }

  async initiatePayment(
    userId: string,
    rawInput: InitiatePaymentInput,
    headerIdempotencyKey?: string,
  ): Promise<{ patientId: string; response: InitiatePaymentResponse; replayed: boolean }> {
    const input = initiatePaymentSchema.parse(rawInput);
    const idempotencyKey =
      headerIdempotencyKey?.trim() || input.idempotencyKey || `pay-idem-${randomUUID()}`;

    const existingByIdem = await this.prisma.payment.findUnique({
      where: { idempotencyKey },
      include: { order: true },
    });
    if (existingByIdem) {
      if (existingByIdem.order.userId !== userId) {
        throw new ConflictException({
          code: ERROR_CODES.PAYMENT_INVALID_STATE,
          message: 'İstek anahtarı başka bir ödeme işlemiyle çakıştı.',
        });
      }
      const reinitiated = await this.paymentProvider.initiate({
        orderId: existingByIdem.orderId,
        amount: Number(existingByIdem.amount),
        currency: 'TRY',
        idempotencyKey,
        returnUrl: input.returnUrl,
      });
      return {
        patientId: existingByIdem.order.patientId,
        response: {
          payment: this.toPaymentRecord(existingByIdem),
          threeDSecureUrl:
            existingByIdem.status === 'requires_action' ? reinitiated.threeDSecureUrl : null,
          threeDSecureToken:
            existingByIdem.status === 'requires_action' ? reinitiated.threeDSecureToken : null,
        },
        replayed: true,
      };
    }

    const order = await this.prisma.order.findFirst({
      where: { id: input.orderId, userId },
    });
    if (!order) {
      throw new NotFoundException({
        code: ERROR_CODES.ORDER_NOT_FOUND,
        message: 'Ödeme başlatılacak sipariş bulunamadı.',
      });
    }
    if (order.status === 'paid') {
      throw new ConflictException({
        code: ERROR_CODES.ORDER_ALREADY_PAID,
        message: 'Bu siparişin ödemesi zaten tamamlanmış.',
      });
    }
    if (order.status !== 'pending') {
      throw new ConflictException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: 'Bu sipariş ödeme başlatmaya uygun durumda değil.',
      });
    }

    const amount = Number(order.total);
    const initiated = await this.paymentProvider.initiate({
      orderId: order.id,
      amount,
      currency: 'TRY',
      idempotencyKey,
      returnUrl: input.returnUrl,
    });

    const created = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        provider: initiated.provider,
        providerReference: initiated.providerReference,
        status: initiated.status,
        amount,
        currency: 'TRY',
        idempotencyKey,
      },
    });

    return {
      patientId: order.patientId,
      response: {
        payment: this.toPaymentRecord(created),
        threeDSecureUrl: initiated.threeDSecureUrl,
        threeDSecureToken: initiated.threeDSecureToken,
      },
      replayed: false,
    };
  }

  async completeThreeDSecure(
    userId: string,
    paymentId: string,
    rawInput: CompleteThreeDSecureInput,
  ): Promise<{ patientId: string; order: OrderDetail; payment: PaymentRecord }> {
    const input = completeThreeDSecureSchema.parse(rawInput);
    const payment = await this.findOwnedPaymentOrThrow(userId, paymentId);

    if (!payment.providerReference) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: 'Ödeme kaydında sağlayıcı referansı bulunamadı.',
      });
    }

    // The client-supplied outcome only drives the mock provider. Real gateways decide the result
    // themselves, so the payment state always comes from the provider, never from the app.
    const verified =
      this.paymentProvider.name === 'mock'
        ? await this.paymentProvider.completeThreeDSecure({
            providerReference: payment.providerReference,
            outcome: input.outcome,
            threeDSecureToken: input.threeDSecureToken,
          })
        : await this.paymentProvider.verify(payment.providerReference);

    return this.reconcilePaymentState(
      payment.id,
      verified.status,
      verified.paidAt,
      verified.refundedAt,
    );
  }

  async verifyPayment(
    userId: string,
    paymentId: string,
  ): Promise<{ patientId: string; order: OrderDetail; payment: PaymentRecord }> {
    const payment = await this.findOwnedPaymentOrThrow(userId, paymentId);
    if (!payment.providerReference) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: 'Ödeme kaydında sağlayıcı referansı bulunamadı.',
      });
    }

    const verified = await this.paymentProvider.verify(payment.providerReference);
    return this.reconcilePaymentState(
      payment.id,
      verified.status,
      verified.paidAt,
      verified.refundedAt,
    );
  }

  async refundPayment(
    userId: string,
    paymentId: string,
    rawInput: RefundPaymentInput,
  ): Promise<{ patientId: string; order: OrderDetail; payment: PaymentRecord }> {
    const input = refundPaymentSchema.parse(rawInput);
    const payment = await this.findOwnedPaymentOrThrow(userId, paymentId);

    if (payment.status === 'refunded') {
      const order = await this.prisma.order.findUniqueOrThrow({
        where: { id: payment.orderId },
        include: ORDER_INCLUDE,
      });
      return {
        patientId: order.patientId,
        order: this.toOrderDetail(order),
        payment: this.toPaymentRecord(payment),
      };
    }

    if (payment.status !== 'succeeded' || !payment.providerReference) {
      throw new ConflictException({
        code: ERROR_CODES.PAYMENT_INVALID_STATE,
        message: 'Yalnızca tamamlanmış ödemeler iade edilebilir.',
      });
    }

    const refunded = await this.paymentProvider.refund({
      providerReference: payment.providerReference,
      amount: Number(payment.amount),
      reason: input.reason,
    });

    return this.reconcilePaymentState(payment.id, 'refunded', null, refunded.refundedAt);
  }

  async handleWebhook(
    provider: string,
    rawBody: string,
    signatureHeader: string | undefined,
    payload: PaymentWebhookPayload,
  ): Promise<{ received: true; status: string }> {
    const parsed = paymentWebhookPayloadSchema.parse(payload);
    if (provider !== this.paymentProvider.name) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_PROVIDER_ERROR,
        message: 'Bilinmeyen ödeme sağlayıcısı webhook çağrısı.',
      });
    }

    if (!this.paymentProvider.verifyWebhookSignature(rawBody, signatureHeader)) {
      throw new UnauthorizedException({
        code: ERROR_CODES.WEBHOOK_SIGNATURE_INVALID,
        message: 'Webhook imzası doğrulanamadı.',
      });
    }

    const payment = await this.prisma.payment.findFirst({
      where: { provider, providerReference: parsed.providerReference },
    });
    if (!payment) {
      return { received: true, status: 'ignored_unknown_reference' };
    }

    const nowIso = new Date().toISOString();
    if (parsed.eventType === 'payment.succeeded') {
      await this.reconcilePaymentState(payment.id, 'succeeded', nowIso, null);
      return { received: true, status: 'succeeded' };
    }
    if (parsed.eventType === 'payment.failed') {
      await this.reconcilePaymentState(payment.id, 'failed', null, null);
      return { received: true, status: 'failed' };
    }
    await this.reconcilePaymentState(payment.id, 'refunded', null, nowIso);
    return { received: true, status: 'refunded' };
  }

  private async reconcilePaymentState(
    paymentId: string,
    nextStatus: 'requires_action' | 'succeeded' | 'failed' | 'refunded',
    paidAtIso: string | null,
    refundedAtIso: string | null,
  ): Promise<{ patientId: string; order: OrderDetail; payment: PaymentRecord }> {
    const transitionResult = await this.prisma.$transaction(async (tx) => {
      const current = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
        include: { order: true },
      });

      let transitionedToSucceeded = false;

      if (nextStatus === 'succeeded' && current.status !== 'succeeded') {
        const paidAt = paidAtIso ? new Date(paidAtIso) : new Date();
        await tx.payment.update({
          where: { id: current.id },
          data: { status: 'succeeded', paidAt },
        });

        if (current.order.status !== 'paid') {
          await tx.order.update({
            where: { id: current.orderId },
            data: { status: 'paid' },
          });

          const parsedDiscounts = storedAppliedDiscountsSchema.safeParse(
            current.order.appliedDiscounts,
          );
          if (parsedDiscounts.success && parsedDiscounts.data.length > 0) {
            const ruleIds = [...new Set(parsedDiscounts.data.map((d) => d.ruleId))];
            await tx.discountRule.updateMany({
              where: { id: { in: ruleIds } },
              data: { usedCount: { increment: 1 } },
            });
          }
        }
        transitionedToSucceeded = true;
      } else if (nextStatus === 'failed' && current.status === 'requires_action') {
        await tx.payment.update({
          where: { id: current.id },
          data: { status: 'failed' },
        });
      } else if (nextStatus === 'refunded' && current.status !== 'refunded') {
        const refundedAt = refundedAtIso ? new Date(refundedAtIso) : new Date();
        await tx.payment.update({
          where: { id: current.id },
          data: { status: 'refunded', refundedAt },
        });
        await tx.order.update({
          where: { id: current.orderId },
          data: { status: 'refunded' },
        });
      }

      const updatedOrder = await tx.order.findUniqueOrThrow({
        where: { id: current.orderId },
        include: ORDER_INCLUDE,
      });
      const updatedPayment = updatedOrder.payments.find((p) => p.id === current.id);
      if (!updatedPayment) {
        throw new NotFoundException({
          code: ERROR_CODES.PAYMENT_NOT_FOUND,
          message: 'Ödeme kaydı bulunamadı.',
        });
      }

      return { updatedOrder, updatedPayment, transitionedToSucceeded };
    });

    if (
      transitionResult.transitionedToSucceeded &&
      transitionResult.updatedPayment.providerReference
    ) {
      await this.enqueueHbysPostPayment(
        transitionResult.updatedOrder.patientId,
        transitionResult.updatedOrder.id,
        transitionResult.updatedPayment,
      );
    }

    return {
      patientId: transitionResult.updatedOrder.patientId,
      order: this.toOrderDetail(transitionResult.updatedOrder),
      payment: this.toPaymentRecord(transitionResult.updatedPayment),
    };
  }

  private async enqueueHbysPostPayment(
    patientId: string,
    orderId: string,
    payment: PaymentRow,
  ): Promise<void> {
    if (!payment.providerReference) return;

    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
      include: { user: true },
    });
    if (!patient?.user) return;

    let hbysPatientId = patient.hbysPatientId;
    if (!hbysPatientId) {
      const matched = await this.hbys.matchPatient({
        localPatientId: patient.id,
        phone: patient.user.phone,
        firstName: patient.firstName,
        lastName: patient.lastName,
        birthDate: patient.birthDate ? patient.birthDate.toISOString().slice(0, 10) : null,
      });
      hbysPatientId = matched.hbysPatientId;
      await this.prisma.patient.update({
        where: { id: patient.id },
        data: { hbysPatientId },
      });
    }

    this.hbysQueue.enqueue({
      hbysPatientId,
      orderId,
      paymentId: payment.id,
      provider: payment.provider,
      providerReference: payment.providerReference,
      amount: Number(payment.amount),
      currency: 'TRY',
      paidAt: (payment.paidAt ?? new Date()).toISOString(),
    });
  }

  private async findOwnedPaymentOrThrow(userId: string, paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, order: { userId } },
      include: { order: true },
    });
    if (!payment) {
      throw new NotFoundException({
        code: ERROR_CODES.PAYMENT_NOT_FOUND,
        message: 'Ödeme kaydı bulunamadı.',
      });
    }
    return payment;
  }

  private toOrderDetail(row: OrderWithPayments): OrderDetail {
    const parsedItems = storedItemsSchema.safeParse(row.items);
    const parsedDiscounts = storedAppliedDiscountsSchema.safeParse(row.appliedDiscounts);

    return {
      id: row.id,
      patientId: row.patientId,
      organizationId: row.organizationId,
      appointmentId: row.appointmentId,
      status: row.status,
      currency: 'TRY',
      subtotal: Number(row.subtotal),
      discountTotal: Number(row.discountTotal),
      total: Number(row.total),
      items: parsedItems.success ? parsedItems.data : [],
      appliedDiscounts: parsedDiscounts.success ? parsedDiscounts.data : [],
      createdAt: row.createdAt.toISOString(),
      payments: row.payments.map((p) => this.toPaymentRecord(p)),
    };
  }

  private toPaymentRecord(row: PaymentRow): PaymentRecord {
    return {
      id: row.id,
      orderId: row.orderId,
      provider: row.provider,
      providerReference: row.providerReference,
      status: row.status,
      amount: Number(row.amount),
      currency: 'TRY',
      paidAt: row.paidAt ? row.paidAt.toISOString() : null,
      refundedAt: row.refundedAt ? row.refundedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
