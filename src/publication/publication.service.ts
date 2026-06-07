import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Publication } from './entities/publication.entity';
import { CreatePublicationDto, UpdatePublicationDto } from './dto/publication.dto';
import { EcoTravelerService } from '../eco-traveler/eco-traveler.service';
import { EcoTravelerMongoService } from '../eco-traveler/eco-traveler-mongo.service';

const AMBASSADOR_BADGE = 'Ambassadeur Éco-Voyage';

@Injectable()
export class PublicationService {
  constructor(
    @InjectRepository(Publication)
    private readonly repo: Repository<Publication>,
    private readonly ecoTravelerService: EcoTravelerService,
    private readonly ecoTravelerMongoService: EcoTravelerMongoService,
  ) {}

  async create(authorId: string, dto: CreatePublicationDto): Promise<Publication> {
    // Les expériences sont toujours publiées directement.
    // Seuls les lieux (type='place') passent par la validation admin.
    let status = 'approved';
    if (dto.type === 'place') {
      const hasAmbassador = await this.ecoTravelerMongoService.hasBadge(authorId, AMBASSADOR_BADGE);
      status = hasAmbassador ? 'approved' : 'pending';
    }

    const pub = this.repo.create({
      author_id: authorId,
      type: dto.type,
      title: dto.title,
      description: dto.description ?? null,
      images: dto.images?.length ? dto.images : null,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
      place_name: dto.place_name ?? null,
      region: dto.region ?? null,
      status,
    });
    const saved = await this.repo.save(pub);
    await this.syncPartagesScore(authorId);
    return saved;
  }

  // Publications propres à l'auteur (dashboard) — toutes, peu importe le statut
  async findByAuthor(authorId: string): Promise<Publication[]> {
    return this.repo.find({
      where: { author_id: authorId },
      order: { created_at: 'DESC' },
    });
  }

  // Publications publiques d'un auteur (page profil) — approuvées uniquement
  async findPublicByAuthor(authorId: string): Promise<Publication[]> {
    return this.repo.find({
      where: { author_id: authorId, status: 'approved' },
      order: { created_at: 'DESC' },
    });
  }

  async findAllExperiences(): Promise<Publication[]> {
    return this.repo.find({
      where: { type: 'experience', status: 'approved' },
      order: { created_at: 'DESC' },
      take: 12,
    });
  }

  async update(
    authorId: string,
    pubId: string,
    dto: UpdatePublicationDto,
  ): Promise<Publication> {
    const pub = await this.findOrFail(pubId);
    if (pub.author_id !== authorId) throw new ForbiddenException('Accès refusé.');

    if (dto.title !== undefined) pub.title = dto.title;
    if (dto.description !== undefined) pub.description = dto.description;
    if (dto.images !== undefined) pub.images = dto.images.length ? dto.images : null;
    if (dto.place_name !== undefined) pub.place_name = dto.place_name;
    if (dto.region !== undefined) pub.region = dto.region;

    return this.repo.save(pub);
  }

  async remove(authorId: string, pubId: string): Promise<{ message: string }> {
    const pub = await this.findOrFail(pubId);
    if (pub.author_id !== authorId) throw new ForbiddenException('Accès refusé.');
    await this.repo.remove(pub);
    await this.syncPartagesScore(authorId);
    return { message: 'Publication supprimée.' };
  }

  private async findOrFail(id: string): Promise<Publication> {
    const pub = await this.repo.findOne({ where: { id } });
    if (!pub) throw new NotFoundException('Publication introuvable.');
    return pub;
  }

  // 1 publication = 20 pts, max 100 (5 publications = score plein)
  private async syncPartagesScore(authorId: string): Promise<void> {
    try {
      const count = await this.repo.count({ where: { author_id: authorId } });
      const score = Math.min(count * 20, 100);
      await this.ecoTravelerService.updateScoreComponent(authorId, 'partages', score);
    } catch {
      // Ne bloque pas la requête si le profil n'existe pas encore
    }
  }
}