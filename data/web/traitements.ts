import { webDb, nowIso } from './database';
import { recordOutboxWeb } from './outbox';
import type { Traitement } from '../models';

async function withAnimal(t: Traitement): Promise<Traitement> {
  const a = await webDb.animaux.get(t.animal_id);
  return { ...t, id_identification: a?.id_identification, nom: a?.nom };
}

export async function getAllTraitements(): Promise<Traitement[]> {
  const rows = await webDb.traitements.orderBy('date_intervention').reverse().toArray();
  return Promise.all(rows.map(withAnimal));
}

export async function getTraitementsByAnimal(animalId: number): Promise<Traitement[]> {
  return webDb.traitements
    .where('animal_id')
    .equals(animalId)
    .reverse()
    .sortBy('date_intervention');
}

export async function getRappelsAVenir(jours = 7): Promise<Traitement[]> {
  const today = new Date().toISOString().split('T')[0];
  const limit = new Date();
  limit.setDate(limit.getDate() + jours);
  const limitStr = limit.toISOString().split('T')[0];
  const rows = await webDb.traitements
    .filter(t => !!t.prochain_rappel && t.prochain_rappel >= today && t.prochain_rappel <= limitStr)
    .toArray();
  return Promise.all(rows.map(withAnimal));
}

export async function getRappelsEnRetard(): Promise<Traitement[]> {
  const today = new Date().toISOString().split('T')[0];
  const rows = await webDb.traitements
    .filter(t => !!t.prochain_rappel && t.prochain_rappel < today)
    .toArray();
  return Promise.all(rows.map(withAnimal));
}

export async function insertTraitement(t: Traitement): Promise<number> {
  const id = await webDb.traitements.add({
    ...t,
    created_at: nowIso(),
  });
  await recordOutboxWeb('insert', 'traitements', id as number, t);
  return id as number;
}

export async function deleteTraitement(id: number): Promise<void> {
  await webDb.traitements.delete(id);
  await recordOutboxWeb('delete', 'traitements', id, {});
}
