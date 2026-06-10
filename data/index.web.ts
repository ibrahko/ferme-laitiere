import { webDb } from './web/database';

export type {
  Animal, AnimalPhoto, CampagneTraite, Traite, LactationPeriode,
  Traitement, Aliment, MouvementStock, Gestation,
} from './models';

export async function initDataStore(): Promise<void> {
  await webDb.open();
}

export * from './web/animaux';
export * from './web/production';
export * from './web/traitements';
export * from './web/stock';
export * from './web/gestations';

export const initDatabase = initDataStore;
