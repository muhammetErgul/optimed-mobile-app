import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { HbysModule } from '../integrations/hbys/hbys.module';
import { PatientsModule } from '../patients/patients.module';
import { PrescriptionsController } from './prescriptions.controller';
import { PrescriptionsService } from './prescriptions.service';

@Module({
  imports: [HbysModule, CatalogModule, PatientsModule],
  controllers: [PrescriptionsController],
  providers: [PrescriptionsService],
})
export class PrescriptionsModule {}
