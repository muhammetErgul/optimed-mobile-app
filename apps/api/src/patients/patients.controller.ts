import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  claimRelativeInvitationSchema,
  createDependentPatientSchema,
  createRelativeInvitationSchema,
  upsertPatientProfileSchema,
  type AccessiblePatientsResponse,
  type ClaimRelativeInvitationInput,
  type CreateDependentPatientInput,
  type CreateRelativeInvitationInput,
  type PatientProfile,
  type PatientRelativesResponse,
  type RelativeInvitationResponse,
  type RelationActionResponse,
  type UpsertPatientProfileInput,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { PatientAccessService } from './patient-access.service';
import { PatientRelationsService } from './patient-relations.service';
import { PatientsService } from './patients.service';

export class CreateRelativeInvitationDto implements CreateRelativeInvitationInput {
  static readonly schema = createRelativeInvitationSchema;
  relationType!: CreateRelativeInvitationInput['relationType'];
  scopes!: CreateRelativeInvitationInput['scopes'];
  expiresInDays!: CreateRelativeInvitationInput['expiresInDays'];
}

export class ClaimRelativeInvitationDto implements ClaimRelativeInvitationInput {
  static readonly schema = claimRelativeInvitationSchema;
  code!: string;
}

export class CreateDependentPatientDto implements CreateDependentPatientInput {
  static readonly schema = createDependentPatientSchema;
  firstName!: string;
  lastName!: string;
  birthDate!: string;
  gender?: CreateDependentPatientInput['gender'];
  email?: string;
  scopes!: CreateDependentPatientInput['scopes'];
}

export class UpsertPatientProfileDto implements UpsertPatientProfileInput {
  static readonly schema = upsertPatientProfileSchema;
  firstName!: string;
  lastName!: string;
  birthDate?: string;
  gender?: 'female' | 'male' | 'other' | 'unspecified';
  email?: string;
}

@ApiTags('patients')
@ApiBearerAuth()
@Controller({ path: 'patients', version: '1' })
export class PatientsController {
  constructor(
    private readonly patients: PatientsService,
    private readonly access: PatientAccessService,
    private readonly relations: PatientRelationsService,
  ) {}

  @ApiOperation({
    summary: 'Oturum sahibinin erişebildiği profilleri (kendisi + yetkili yakınları) listeler',
  })
  @Get('accessible')
  getAccessible(@CurrentUser() user: AuthUser): Promise<AccessiblePatientsResponse> {
    return this.access.listAccessible(user.id);
  }

  @Audited({ action: 'patient.profile.read', resourceType: 'patient', strict: true })
  @ApiOperation({ summary: 'Oturum sahibinin hasta profilini getirir' })
  @Get('me')
  async getMe(@CurrentUser() user: AuthUser, @Req() req: AuthedRequest): Promise<PatientProfile> {
    const profile = await this.patients.getOwnProfile(user.id);
    req.auditPatientId = profile.id;
    return profile;
  }

  @Audited({ action: 'patient.profile.write', resourceType: 'patient' })
  @ApiOperation({ summary: 'Oturum sahibinin hasta profilini oluşturur/günceller' })
  @Put('me')
  async putMe(
    @CurrentUser() user: AuthUser,
    @Body() body: UpsertPatientProfileDto,
    @Req() req: AuthedRequest,
  ): Promise<PatientProfile> {
    const profile = await this.patients.upsertOwnProfile(user.id, body);
    req.auditPatientId = profile.id;
    return profile;
  }

  @Audited({ action: 'patient.relative.invitation.create', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta yakını için tek kullanımlık davet kodu oluşturur' })
  @Post('relatives/invitations')
  async createRelativeInvitation(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateRelativeInvitationDto,
    @Req() req: AuthedRequest,
  ): Promise<RelativeInvitationResponse> {
    const profile = await this.patients.getOwnProfile(user.id);
    req.auditPatientId = profile.id;
    return this.relations.createInvitation(user.id, body);
  }

  @Audited({ action: 'patient.relative.invitation.claim', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta yakını davet kodunu kullanarak onay talebi oluşturur' })
  @Post('relatives/claim')
  async claimRelativeInvitation(
    @CurrentUser() user: AuthUser,
    @Body() body: ClaimRelativeInvitationDto,
    @Req() req: AuthedRequest,
  ): Promise<RelationActionResponse> {
    const result = await this.relations.claimInvitation(user.id, body.code);
    req.auditPatientId = result.patientId;
    return { status: result.status };
  }

  @Audited({ action: 'patient.relative.list', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta sahibinin etkin ve bekleyen hasta yakını ilişkilerini listeler' })
  @Get('relatives')
  async listRelativeRelations(
    @CurrentUser() user: AuthUser,
    @Req() req: AuthedRequest,
  ): Promise<PatientRelativesResponse> {
    const profile = await this.patients.getOwnProfile(user.id);
    req.auditPatientId = profile.id;
    return this.relations.listOwnedRelations(user.id);
  }

  @Audited({ action: 'patient.relative.pending.list', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta sahibine gelen onay bekleyen erişim taleplerini listeler' })
  @Get('relatives/pending')
  async listPendingRelativeRequests(
    @CurrentUser() user: AuthUser,
    @Req() req: AuthedRequest,
  ): Promise<PatientRelativesResponse> {
    const profile = await this.patients.getOwnProfile(user.id);
    req.auditPatientId = profile.id;
    return this.relations.listPendingRequests(user.id);
  }

  @Audited({ action: 'patient.relative.approve', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta yakınının erişim talebini onaylar' })
  @Post('relatives/:id/approve')
  async approveRelative(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) relationId: string,
    @Req() req: AuthedRequest,
  ): Promise<RelationActionResponse> {
    const result = await this.relations.approveRelation(user.id, relationId);
    req.auditPatientId = result.patientId;
    return { status: result.status };
  }

  @Audited({ action: 'patient.relative.reject', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta yakınının erişim talebini reddeder' })
  @Post('relatives/:id/reject')
  async rejectRelative(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) relationId: string,
    @Req() req: AuthedRequest,
  ): Promise<RelationActionResponse> {
    const result = await this.relations.rejectRelation(user.id, relationId);
    req.auditPatientId = result.patientId;
    return { status: result.status };
  }

  @Audited({ action: 'patient.relative.revoke', resourceType: 'patient_relation' })
  @ApiOperation({ summary: 'Hasta yakınının aktif erişimini veya davetini iptal eder' })
  @Delete('relatives/:id')
  async revokeRelative(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) relationId: string,
    @Req() req: AuthedRequest,
  ): Promise<RelationActionResponse> {
    const result = await this.relations.revokeRelation(user.id, relationId);
    req.auditPatientId = result.patientId;
    return { status: result.status };
  }

  @Audited({ action: 'patient.dependent.create', resourceType: 'patient' })
  @ApiOperation({ summary: '18 yaş altındaki çocuk için veli erişimli hasta profili oluşturur' })
  @Post('dependents')
  async createDependent(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateDependentPatientDto,
    @Req() req: AuthedRequest,
  ): Promise<PatientProfile> {
    const profile = await this.relations.createDependent(user.id, body);
    req.auditPatientId = profile.id;
    return profile;
  }
}
