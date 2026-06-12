import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/roles.enum';
import { PublicationService } from './publication.service';
import { CreatePublicationDto, UpdatePublicationDto } from './dto/publication.dto';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Publications')
@Controller('publications')
export class PublicationController {
  constructor(private readonly service: PublicationService) {}

  // Éco-voyageur publie un lieu ou une expérience
  @ApiBearerAuth('bearer')
  @Roles(Role.ECO_TRAVELER)
  @Post()
  create(@Req() req: any, @Body() dto: CreatePublicationDto) {
    return this.service.create(req.user.sub, dto);
  }

  // Ses propres publications (dashboard)
  @ApiBearerAuth('bearer')
  @Roles(Role.ECO_TRAVELER)
  @Get('mine')
  findMine(@Req() req: any) {
    return this.service.findByAuthor(req.user.sub);
  }

  // Expériences approuvées — page publique Destinations
  @Public()
  @Get('experiences')
  findAllExperiences() {
    return this.service.findAllExperiences();
  }

  // Publications publiques d'un voyageur (page profil)
  @Public()
  @Get('author/:authorId')
  findByAuthor(@Param('authorId') authorId: string) {
    return this.service.findPublicByAuthor(authorId);
  }

  // Modifier
  @ApiBearerAuth('bearer')
  @Roles(Role.ECO_TRAVELER)
  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdatePublicationDto) {
    return this.service.update(req.user.sub, id, dto);
  }

  // Supprimer
  @ApiBearerAuth('bearer')
  @Roles(Role.ECO_TRAVELER)
  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.service.remove(req.user.sub, id);
  }
}