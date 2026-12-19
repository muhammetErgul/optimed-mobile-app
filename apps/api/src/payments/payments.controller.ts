import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  completeThreeDSecureSchema,
  createOrderSchema,
  ERROR_CODES,
  initiatePaymentSchema,
  listOrdersQuerySchema,
  paymentWebhookPayloadSchema,
  refundPaymentSchema,
  type AppChannelName,
  type CompleteThreeDSecureInput,
  type CreateOrderInput,
  type InitiatePaymentInput,
  type InitiatePaymentResponse,
  type ListOrdersQuery,
  type OrderDetail,
  type Paginated,
  type PaymentRecord,
  type PaymentWebhookPayload,
  type QuoteCartItem,
  type RefundPaymentInput,
} from '@optimed/shared';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, Public, type AuthedRequest, type AuthUser } from '../common/request.types';
import { PaymentsService } from './payments.service';

export class CreateOrderDto implements CreateOrderInput {
  static readonly schema = createOrderSchema;
  hospitalId?: string;
  hospitalCode?: string;
  appointmentId?: string;
  channel!: AppChannelName;
  items!: QuoteCartItem[];
  idempotencyKey?: string;
}

export class ListOrdersQueryDto implements ListOrdersQuery {
  static readonly schema = listOrdersQuerySchema;
  page!: number;
  pageSize!: number;
}

export class InitiatePaymentDto implements InitiatePaymentInput {
  static readonly schema = initiatePaymentSchema;
  orderId!: string;
  idempotencyKey?: string;
  returnUrl?: string;
}

export class CompleteThreeDSecureDto implements CompleteThreeDSecureInput {
  static readonly schema = completeThreeDSecureSchema;
  outcome!: 'authenticated' | 'failed';
  threeDSecureToken?: string;
}

export class RefundPaymentDto implements RefundPaymentInput {
  static readonly schema = refundPaymentSchema;
  reason?: string;
}

export class PaymentWebhookDto implements PaymentWebhookPayload {
  static readonly schema = paymentWebhookPayloadSchema;
  eventId!: string;
  eventType!: 'payment.succeeded' | 'payment.failed' | 'payment.refunded';
  providerReference!: string;
}

export interface PaymentOutcomeResponse {
  order: OrderDetail;
  payment: PaymentRecord;
}

@ApiTags('orders')
@ApiBearerAuth()
@Controller({ path: 'orders', version: '1' })
@UseGuards(HealthConsentGuard)
export class OrdersController {
  constructor(private readonly payments: PaymentsService) {}

  @Audited({ action: 'order.create', resourceType: 'order' })
  @ApiOperation({
    summary: 'İndirim motoruyla sunucu tarafında fiyat hesaplayarak yeni sipariş oluşturur',
  })
  @Post()
  async createOrder(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateOrderDto,
    @Headers('idempotency-key') idempotencyHeader: string | undefined,
    @Req() req: AuthedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OrderDetail> {
    const { patientId, order, replayed } = await this.payments.createOrder(
      user.id,
      body,
      idempotencyHeader,
    );
    req.auditPatientId = patientId;
    res.status(replayed ? HttpStatus.OK : HttpStatus.CREATED);
    return order;
  }

  @Audited({ action: 'order.list', resourceType: 'order' })
  @ApiOperation({ summary: 'Oturum sahibinin siparişlerini ve makbuzlarını sayfalı listeler' })
  @Get()
  async listOrders(
    @CurrentUser() user: AuthUser,
    @Query() query: ListOrdersQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<Paginated<OrderDetail>> {
    const { patientId, result } = await this.payments.listOrders(user.id, query);
    req.auditPatientId = patientId;
    return result;
  }

  @Audited({ action: 'order.read', resourceType: 'order' })
  @ApiOperation({ summary: 'Tekil sipariş ve ödeme/makbuz detayını getirir' })
  @Get(':id')
  async getOrder(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthedRequest,
  ): Promise<OrderDetail> {
    const { patientId, order } = await this.payments.getOrder(user.id, id);
    req.auditPatientId = patientId;
    return order;
  }
}

@ApiTags('payments')
@ApiBearerAuth()
@Controller({ path: 'payments', version: '1' })
@UseGuards(HealthConsentGuard)
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Audited({ action: 'payment.initiate', resourceType: 'payment' })
  @ApiOperation({
    summary:
      'Sipariş için 3D Secure ödeme oturumu başlatır (kart verisi kabul etmez, yalnızca sağlayıcı referansı döner)',
  })
  @Post('initiate')
  async initiate(
    @CurrentUser() user: AuthUser,
    @Body() body: InitiatePaymentDto,
    @Headers('idempotency-key') idempotencyHeader: string | undefined,
    @Req() req: AuthedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<InitiatePaymentResponse> {
    const { patientId, response, replayed } = await this.payments.initiatePayment(
      user.id,
      body,
      idempotencyHeader,
    );
    req.auditPatientId = patientId;
    res.status(replayed ? HttpStatus.OK : HttpStatus.CREATED);
    return response;
  }

  @Audited({ action: 'payment.3ds_callback', resourceType: 'payment' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '3D Secure doğrulama dönüşünü işler ve HBYS tahsilat kuyruğunu tetikler',
  })
  @Post(':id/3ds-callback')
  async completeThreeDSecure(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CompleteThreeDSecureDto,
    @Req() req: AuthedRequest,
  ): Promise<PaymentOutcomeResponse> {
    const { patientId, order, payment } = await this.payments.completeThreeDSecure(
      user.id,
      id,
      body,
    );
    req.auditPatientId = patientId;
    return { order, payment };
  }

  @Audited({ action: 'payment.verify', resourceType: 'payment' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ödeme durumunu sağlayıcı üzerinden sorgular ve günceller' })
  @Post(':id/verify')
  async verify(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthedRequest,
  ): Promise<PaymentOutcomeResponse> {
    const { patientId, order, payment } = await this.payments.verifyPayment(user.id, id);
    req.auditPatientId = patientId;
    return { order, payment };
  }

  @Audited({ action: 'payment.refund', resourceType: 'payment' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Tamamlanmış bir ödemenin iadesini başlatır' })
  @Post(':id/refund')
  async refund(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: RefundPaymentDto,
    @Req() req: AuthedRequest,
  ): Promise<PaymentOutcomeResponse> {
    if (!this.config.get('PATIENT_SELF_REFUND_ENABLED', { infer: true })) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'İade talepleri şu an yalnızca çağrı merkezi üzerinden alınmaktadır.',
      });
    }
    const { patientId, order, payment } = await this.payments.refundPayment(user.id, id, body);
    req.auditPatientId = patientId;
    return { order, payment };
  }

  @Public()
  @Audited({ action: 'payment.webhook', resourceType: 'payment' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sanal POS sağlayıcılarından gelen imzalı webhook bildirimlerini işler',
  })
  @Post('webhooks/:provider')
  handleWebhook(
    @Param('provider') provider: string,
    @Headers('x-payment-signature') signature: string | undefined,
    @Body() body: PaymentWebhookDto,
  ): Promise<{ received: true; status: string }> {
    const canonicalRawPayload = JSON.stringify({
      eventId: body.eventId,
      eventType: body.eventType,
      providerReference: body.providerReference,
    });
    return this.payments.handleWebhook(provider, canonicalRawPayload, signature, body);
  }
}
