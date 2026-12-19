import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { HbysModule } from '../integrations/hbys/hbys.module';
import { PatientsModule } from '../patients/patients.module';
import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';

@Module({
  imports: [HbysModule, CatalogModule, PatientsModule],
  controllers: [ResultsController],
  providers: [ResultsService],
  exports: [ResultsService],
})
export class ResultsModule {}
