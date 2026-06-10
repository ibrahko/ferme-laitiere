import { getDb } from '@/db/schema';
import * as db from '@/db';

export type {
  Animal, AnimalPhoto, CampagneTraite, Traite, LactationPeriode,
  Traitement, Aliment, MouvementStock, Gestation,
} from './models';

export async function initDataStore(): Promise<void> {
  getDb();
}

export const initDatabase = () => Promise.resolve(db.initDatabase());
export const getDbAsync = () => Promise.resolve(getDb());

// Animaux
export const getAllAnimaux = () => Promise.resolve(db.getAllAnimaux());
export const getAnimalById = (id: number) => Promise.resolve(db.getAnimalById(id));
export const getAnimalByIdentification = (code: string) => Promise.resolve(db.getAnimalByIdentification(code));
export const getFemellesEnLactation = () => Promise.resolve(db.getFemellesEnLactation());
export const getFemellesActives = () => Promise.resolve(db.getFemellesActives());
export const getStatsAnimaux = () => Promise.resolve(db.getStatsAnimaux());
export const getPhotosAnimal = (id: number) => Promise.resolve(db.getPhotosAnimal(id));
export const addPhotoAnimal = (id: number, c: string, d?: string) => Promise.resolve(db.addPhotoAnimal(id, c, d));
export const deletePhotoAnimal = (id: number) => Promise.resolve(db.deletePhotoAnimal(id));
export const insertAnimal = (a: db.Animal) => Promise.resolve(db.insertAnimal(a));
export const updateAnimal = (id: number, a: Partial<db.Animal>) => Promise.resolve(db.updateAnimal(id, a));
export const updateEtatAnimal = (id: number, etat: db.Animal['etat']) => Promise.resolve(db.updateEtatAnimal(id, etat));
export const updatePhotoAnimal = (id: number, c: string) => Promise.resolve(db.updatePhotoAnimal(id, c));
export const deleteAnimal = (id: number) => Promise.resolve(db.deleteAnimal(id));

// Production
export const getCampagnesDuJour = (date: string) => Promise.resolve(db.getCampagnesDuJour(date));
export const getCampagneById = (id: number) => Promise.resolve(db.getCampagneById(id));
export const getTraitesByCampagne = (id: number) => Promise.resolve(db.getTraitesByCampagne(id));
export const saveCampagneTraite = (...args: Parameters<typeof db.saveCampagneTraite>) =>
  Promise.resolve(db.saveCampagneTraite(...args));
export const getHistoriqueProduction = (days?: number) => Promise.resolve(db.getHistoriqueProduction(days));
export const getProductionParAnimal = (id: number, limit?: number) =>
  Promise.resolve(db.getProductionParAnimal(id, limit));
export const getTotalProductionMois = (y: number, m: number) => Promise.resolve(db.getTotalProductionMois(y, m));
export const getLactationPeriodesByAnimal = (id: number) => Promise.resolve(db.getLactationPeriodesByAnimal(id));

// Traitements
export const getAllTraitements = () => Promise.resolve(db.getAllTraitements());
export const getTraitementsByAnimal = (id: number) => Promise.resolve(db.getTraitementsByAnimal(id));
export const getRappelsAVenir = (j?: number) => Promise.resolve(db.getRappelsAVenir(j));
export const getRappelsEnRetard = () => Promise.resolve(db.getRappelsEnRetard());
export const insertTraitement = (t: db.Traitement) => Promise.resolve(db.insertTraitement(t));
export const deleteTraitement = (id: number) => Promise.resolve(db.deleteTraitement(id));

// Stock
export const getAllAliments = () => Promise.resolve(db.getAllAliments());
export const getRecentMouvements = (l?: number) => Promise.resolve(db.getRecentMouvements(l));
export const getAlimentsEnAlerte = () => Promise.resolve(db.getAlimentsEnAlerte());
export const insertAliment = (a: db.Aliment) => Promise.resolve(db.insertAliment(a));
export const enregistrerMouvement = (m: db.MouvementStock) => Promise.resolve(db.enregistrerMouvement(m));
export const getMouvementsRecents = (l?: number) => Promise.resolve(db.getMouvementsRecents(l));
export const syncStockAlertFlags = () => Promise.resolve(db.syncStockAlertFlags());

// Gestations
export const getGestationsEnCours = () => Promise.resolve(db.getGestationsEnCours());
export const getGestationsByAnimal = (id: number) => Promise.resolve(db.getGestationsByAnimal(id));
export const insertGestation = (g: db.Gestation) => Promise.resolve(db.insertGestation(g));
export const terminerGestation = (...args: Parameters<typeof db.terminerGestation>) =>
  Promise.resolve(db.terminerGestation(...args));
export const signalerAvortement = (id: number, animalId: number) =>
  Promise.resolve(db.signalerAvortement(id, animalId));
