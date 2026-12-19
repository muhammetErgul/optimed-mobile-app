import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { HbysModule } from '../integrations/hbys/hbys.module';
import { PatientsModule } from '../patients/patients.module';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';

@Module({
  imports: [HbysModule, CatalogModule, PatientsModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
