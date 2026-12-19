import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module';
import { CatalogModule } from '../catalog/catalog.module';
import { HbysModule } from '../integrations/hbys/hbys.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ResultsModule } from '../results/results.module';
import { AiModulesController } from './ai-modules.controller';
import { AiProviderModule } from './ai-provider.module';
import { AiController } from './ai.controller';
import { AppointmentAssistantService } from './appointment-assistant.service';
import { DigitalTriageService } from './digital-triage.service';
import { FoodCalorieService } from './food-calorie.service';
import { RecommendationService } from './recommendation.service';
import { ResultExplanationService } from './result-explanation.service';

@Module({
  imports: [PrismaModule, CatalogModule, AppointmentsModule, HbysModule, ResultsModule, AiProviderModule],
  controllers: [AiController, AiModulesController],
  providers: [
    AppointmentAssistantService,
    DigitalTriageService,
    ResultExplanationService,
    FoodCalorieService,
    RecommendationService,
  ],
})
export class AiModule {}
