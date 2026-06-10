import Dexie, { type EntityTable } from 'dexie';
import type {
  Animal, AnimalPhoto, CampagneTraite, Traite, Traitement,
  Aliment, MouvementStock, Gestation, SyncOutboxEntry,
} from '../models';

export type StockNotifFlag = { aliment_id: number; en_alerte: number };

class FermeDatabase extends Dexie {
  animaux!: EntityTable<Animal, 'id'>;
  animal_photos!: EntityTable<AnimalPhoto, 'id'>;
  campagnes_traite!: EntityTable<CampagneTraite, 'id'>;
  traites!: EntityTable<Traite, 'id'>;
  traitements!: EntityTable<Traitement, 'id'>;
  aliments!: EntityTable<Aliment, 'id'>;
  mouvements_stock!: EntityTable<MouvementStock, 'id'>;
  gestations!: EntityTable<Gestation, 'id'>;
  stock_notif_flags!: EntityTable<StockNotifFlag, 'aliment_id'>;
  sync_outbox!: EntityTable<SyncOutboxEntry, 'id'>;
  sync_metadata!: EntityTable<{ key: string; value: string }, 'key'>;

  constructor() {
    super('ferme_laitiere');
    this.version(1).stores({
      animaux: '++id, id_identification, sexe, etat, updated_at',
      animal_photos: '++id, animal_id, date_prise',
      campagnes_traite: '++id, date, [date+periode]',
      traites: '++id, campagne_id, animal_id',
      traitements: '++id, animal_id, date_intervention, prochain_rappel',
      aliments: '++id, nom',
      mouvements_stock: '++id, aliment_id, created_at',
      gestations: '++id, animal_id, statut, date_mise_bas_estimee',
      stock_notif_flags: 'aliment_id',
      sync_outbox: '++id, synced_at, created_at',
      sync_metadata: 'key',
    });
  }
}

export const webDb = new FermeDatabase();

export function nowIso(): string {
  return new Date().toISOString();
}
