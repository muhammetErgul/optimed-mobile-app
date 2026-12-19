import { Injectable, NotFoundException } from '@nestjs/common';
import type { Patient } from '@prisma/client';
import { ERROR_CODES, type PatientProfile, type UpsertPatientProfileInput } from '@optimed/shared';
import { upsertPatientProfileSchema } from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOwnProfile(userId: string): Promise<PatientProfile> {
    const patient = await this.prisma.patient.findFirst({ where: { userId, deletedAt: null } });
    if (!patient) {
      throw new NotFoundException({
        code: ERROR_CODES.PROFILE_NOT_FOUND,
        message: 'Hasta profili henüz oluşturulmadı.',
      });
    }
    return this.toProfile(patient);
  }

  async upsertOwnProfile(
    userId: string,
    input: UpsertPatientProfileInput,
  ): Promise<PatientProfile> {
    const data = upsertPatientProfileSchema.parse(input);
    const fields = {
      firstName: data.firstName,
      lastName: data.lastName,
      birthDate: data.birthDate ? new Date(`${data.birthDate}T00:00:00.000Z`) : null,
      gender: data.gender,
      email: data.email ?? null,
    };
    const patient = await this.prisma.patient.upsert({
      where: { userId },
      update: fields,
      create: { userId, ...fields },
    });
    return this.toProfile(patient);
  }

  private toProfile(patient: Patient): PatientProfile {
    return {
      id: patient.id,
      firstName: patient.firstName,
      lastName: patient.lastName,
      birthDate: patient.birthDate ? patient.birthDate.toISOString().slice(0, 10) : null,
      gender: patient.gender,
      email: patient.email,
    };
  }
}
