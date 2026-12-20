import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  localizeDepartmentName,
  localizeDoctorTitle,
  type AppointmentItem,
  type CreateAppointmentInput,
  type ListAppointmentsQuery,
  type Paginated,
  type SlotsQuery,
  type SlotsResponse,
  type SupportedLocale,
  type UpdateAppointmentInput,
} from '@optimed/shared';
import { CatalogService } from '../catalog/catalog.service';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PatientAccessService } from '../patients/patient-access.service';
import { PrismaService } from '../prisma/prisma.service';

type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: { hospital: true; department: true; doctor: true };
}>;

const APPOINTMENT_INCLUDE = {
  hospital: true,
  department: true,
  doctor: true,
} as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
    private readonly patientAccess: PatientAccessService,
  ) {}

  async getSlots(query: SlotsQuery): Promise<SlotsResponse> {
    await this.catalog.ensureSynced();
    const doctor = await this.prisma.doctor.findFirst({
      where: { id: query.doctorId, isActive: true, deletedAt: null },
    });
    if (!doctor?.hbysDoctorId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Seçilen hekim bulunamadı.',
      });
    }

    const dayStart = new Date(`${query.date}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart.getTime() + MS_PER_DAY);

    const [hbysSlots, localAppointments] = await Promise.all([
      this.hbys.listAvailableSlots({ hbysDoctorId: doctor.hbysDoctorId, date: query.date }),
      this.prisma.appointment.findMany({
        where: {
          doctorId: doctor.id,
          deletedAt: null,
          status: { not: 'cancelled' },
          startsAt: { gte: dayStart, lt: dayEnd },
        },
        select: { startsAt: true },
      }),
    ]);

    const locallyTaken = new Set(localAppointments.map((row) => row.startsAt.toISOString()));
    return {
      doctorId: doctor.id,
      date: query.date,
      slots: hbysSlots.map((slot) => ({
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        available: slot.available && !locallyTaken.has(slot.startsAt),
      })),
    };
  }

  async listMine(
    userId: string,
    query: ListAppointmentsQuery,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId?: string; result: Paginated<AppointmentItem> }> {
    const patient = await this.patientAccess.resolveTargetPatient(
      userId,
      query.patientId,
      'appointments',
    );
    if (!patient) {
      return {
        result: { items: [], page: query.page, pageSize: query.pageSize, total: 0 },
      };
    }

    const where: Prisma.AppointmentWhereInput = {
      patientId: patient.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: APPOINTMENT_INCLUDE,
        orderBy: { startsAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      patientId: patient.id,
      result: {
        items: rows.map((row) => this.toItem(row, locale)),
        page: query.page,
        pageSize: query.pageSize,
        total,
      },
    };
  }

  async getOne(
    userId: string,
    appointmentId: string,
    requestedPatientId?: string,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId: string; item: AppointmentItem }> {
    const patient = await this.patientAccess.resolveTargetPatient(
      userId,
      requestedPatientId,
      'appointments',
    );
    if (!patient) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Randevu bulunamadı.',
      });
    }
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, patientId: patient.id, deletedAt: null },
      include: APPOINTMENT_INCLUDE,
    });
    if (!appointment) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Randevu bulunamadı.',
      });
    }
    return { patientId: patient.id, item: this.toItem(appointment, locale) };
  }

  async create(
    userId: string,
    input: CreateAppointmentInput,
    headerIdempotencyKey?: string,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId: string; item: AppointmentItem; replayed: boolean }> {
    const patient = await this.prisma.patient.findFirst({
      where: { userId, deletedAt: null },
      include: { user: true },
    });
    if (!patient?.user) {
      throw new NotFoundException({
        code: ERROR_CODES.PROFILE_NOT_FOUND,
        message: 'Randevu almadan önce hasta profilinizi tamamlayın.',
      });
    }

    const idempotencyKey = headerIdempotencyKey?.trim() || input.idempotencyKey;
    if (idempotencyKey) {
      const existing = await this.prisma.appointment.findUnique({
        where: { idempotencyKey },
        include: APPOINTMENT_INCLUDE,
      });
      if (existing) {
        if (existing.patientId !== patient.id) {
          throw new ConflictException({
            code: ERROR_CODES.SLOT_UNAVAILABLE,
            message: 'İstek anahtarı başka bir işlemle çakıştı.',
          });
        }
        return { patientId: patient.id, item: this.toItem(existing, locale), replayed: true };
      }
    }

    const startsAt = new Date(input.startsAt);
    if (startsAt.getTime() <= Date.now()) {
      throw new BadRequestException({
        code: ERROR_CODES.SLOT_IN_PAST,
        message: 'Geçmiş bir tarih veya saat için randevu alınamaz.',
      });
    }

    await this.catalog.ensureSynced();
    const doctor = await this.prisma.doctor.findFirst({
      where: {
        id: input.doctorId,
        hospitalId: input.hospitalId,
        departmentId: input.departmentId,
        isActive: true,
        deletedAt: null,
      },
      include: { hospital: true, department: true },
    });
    if (!doctor?.hbysDoctorId || !doctor.department.hbysDepartmentId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Seçilen hastane, bölüm veya hekim bulunamadı.',
      });
    }

    const localConflict = await this.prisma.appointment.findFirst({
      where: {
        doctorId: doctor.id,
        startsAt,
        deletedAt: null,
        status: { not: 'cancelled' },
      },
    });
    if (localConflict) {
      throw new ConflictException({
        code: ERROR_CODES.SLOT_UNAVAILABLE,
        message: 'Seçilen randevu saati dolu. Lütfen başka bir saat seçin.',
      });
    }

    const hbysPatientId = await this.ensureHbysPatientId(patient, patient.user.phone);
    const createdInHbys = await this.hbys.createAppointment({
      hbysPatientId,
      hospitalCode: doctor.hospital.code,
      hbysDepartmentId: doctor.department.hbysDepartmentId,
      hbysDoctorId: doctor.hbysDoctorId,
      startsAt: startsAt.toISOString(),
      idempotencyKey,
    });

    const created = await this.prisma.appointment.create({
      data: {
        patientId: patient.id,
        bookedByUserId: userId,
        hospitalId: doctor.hospitalId,
        departmentId: doctor.departmentId,
        doctorId: doctor.id,
        startsAt: new Date(createdInHbys.startsAt),
        endsAt: new Date(createdInHbys.endsAt),
        status: createdInHbys.status,
        hbysAppointmentId: createdInHbys.hbysAppointmentId,
        idempotencyKey: idempotencyKey ?? null,
      },
      include: APPOINTMENT_INCLUDE,
    });

    return { patientId: patient.id, item: this.toItem(created, locale), replayed: false };
  }

  async reschedule(
    userId: string,
    appointmentId: string,
    input: UpdateAppointmentInput,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId: string; item: AppointmentItem }> {
    const { patient, appointment } = await this.findOwnedOrThrow(userId, appointmentId);
    if (appointment.status === 'cancelled') {
      throw new ConflictException({
        code: ERROR_CODES.APPOINTMENT_ALREADY_CANCELLED,
        message: 'İptal edilmiş bir randevu güncellenemez.',
      });
    }

    const nextStart = new Date(input.startsAt);
    if (nextStart.getTime() <= Date.now()) {
      throw new BadRequestException({
        code: ERROR_CODES.SLOT_IN_PAST,
        message: 'Geçmiş bir tarih veya saat için randevu alınamaz.',
      });
    }

    if (
      !appointment.doctor?.hbysDoctorId ||
      !appointment.department.hbysDepartmentId ||
      !patient.user
    ) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Randevuya ait hekim bilgisi bulunamadı.',
      });
    }

    const localConflict = await this.prisma.appointment.findFirst({
      where: {
        id: { not: appointment.id },
        doctorId: appointment.doctor.id,
        startsAt: nextStart,
        deletedAt: null,
        status: { not: 'cancelled' },
      },
    });
    if (localConflict) {
      throw new ConflictException({
        code: ERROR_CODES.SLOT_UNAVAILABLE,
        message: 'Seçilen randevu saati dolu.',
      });
    }

    const hbysPatientId = await this.ensureHbysPatientId(patient, patient.user.phone);
    const createdInHbys = await this.hbys.createAppointment({
      hbysPatientId,
      hospitalCode: appointment.hospital.code,
      hbysDepartmentId: appointment.department.hbysDepartmentId,
      hbysDoctorId: appointment.doctor.hbysDoctorId,
      startsAt: nextStart.toISOString(),
    });

    if (
      appointment.hbysAppointmentId &&
      appointment.hbysAppointmentId !== createdInHbys.hbysAppointmentId
    ) {
      await this.hbys.cancelAppointment(appointment.hbysAppointmentId);
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointment.id },
      data: {
        startsAt: new Date(createdInHbys.startsAt),
        endsAt: new Date(createdInHbys.endsAt),
        status: createdInHbys.status,
        hbysAppointmentId: createdInHbys.hbysAppointmentId,
      },
      include: APPOINTMENT_INCLUDE,
    });

    return { patientId: patient.id, item: this.toItem(updated, locale) };
  }

  async cancel(
    userId: string,
    appointmentId: string,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId: string; item: AppointmentItem }> {
    const { patient, appointment } = await this.findOwnedOrThrow(userId, appointmentId);
    if (appointment.status === 'cancelled') {
      throw new ConflictException({
        code: ERROR_CODES.APPOINTMENT_ALREADY_CANCELLED,
        message: 'Bu randevu zaten iptal edilmiş.',
      });
    }

    if (appointment.hbysAppointmentId) {
      await this.hbys.cancelAppointment(appointment.hbysAppointmentId);
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointment.id },
      data: { status: 'cancelled', cancelledAt: new Date() },
      include: APPOINTMENT_INCLUDE,
    });
    return { patientId: patient.id, item: this.toItem(updated, locale) };
  }

  private async findOwnedOrThrow(userId: string, appointmentId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { userId, deletedAt: null },
      include: { user: true },
    });
    if (!patient) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Randevu bulunamadı.',
      });
    }
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, patientId: patient.id, deletedAt: null },
      include: APPOINTMENT_INCLUDE,
    });
    if (!appointment) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Randevu bulunamadı.',
      });
    }
    return { patient, appointment };
  }

  private async ensureHbysPatientId(
    patient: {
      id: string;
      hbysPatientId: string | null;
      firstName: string;
      lastName: string;
      birthDate: Date | null;
    },
    phone: string,
  ): Promise<string> {
    if (patient.hbysPatientId) return patient.hbysPatientId;
    const matched = await this.hbys.matchPatient({
      localPatientId: patient.id,
      phone,
      firstName: patient.firstName,
      lastName: patient.lastName,
      birthDate: patient.birthDate ? patient.birthDate.toISOString().slice(0, 10) : null,
    });
    await this.prisma.patient.update({
      where: { id: patient.id },
      data: { hbysPatientId: matched.hbysPatientId },
    });
    return matched.hbysPatientId;
  }

  private toItem(row: AppointmentWithRelations, locale: SupportedLocale = 'tr'): AppointmentItem {
    return {
      id: row.id,
      patientId: row.patientId,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt ? row.endsAt.toISOString() : null,
      status: row.status,
      cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
      hospital: {
        id: row.hospital.id,
        code: row.hospital.code,
        name: row.hospital.name,
      },
      department: {
        id: row.department.id,
        slug: row.department.slug,
        name: localizeDepartmentName(row.department.slug, row.department.name, locale),
      },
      doctor: row.doctor
        ? {
            id: row.doctor.id,
            fullName: row.doctor.fullName,
            title: localizeDoctorTitle(row.doctor.title, locale),
            photoUrl: row.doctor.photoUrl,
          }
        : null,
    };
  }
}
