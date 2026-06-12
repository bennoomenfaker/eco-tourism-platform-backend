import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Publication } from './entities/publication.entity';
import { PublicationService } from './publication.service';
import { PublicationController } from './publication.controller';
import { EcoTravelerModule } from '../eco-traveler/eco-traveler.module';

@Module({
  imports: [TypeOrmModule.forFeature([Publication]), EcoTravelerModule],
  providers: [PublicationService],
  controllers: [PublicationController],
  exports: [PublicationService],
})
export class PublicationModule {}