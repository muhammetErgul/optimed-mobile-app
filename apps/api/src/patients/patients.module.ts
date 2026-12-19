import { Module } from '@nestjs/common';
import { HbysModule } from '../integrations/hbys/hbys.module';
import { PatientAccessService } from './patient-access.service';
import { PatientsController } from './patients.controller';
import { PatientRelationsService } from './patient-relations.service';
import { PatientsService } from './patients.service';

@Module({
  imports: [HbysModule],
  controllers: [PatientsController],
  providers: [PatientsService, PatientAccessService, PatientRelationsService],
  exports: [PatientsService, PatientAccessService],
})
export class PatientsModule {}
