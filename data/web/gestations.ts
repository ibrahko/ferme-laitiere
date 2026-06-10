import { addMonths, format } from 'date-fns';
import { webDb, nowIso } from './database';
import { recordOutboxWeb } from './outbox';
import type { Gestation } from '../models';

async function withAnimal(g: Gestation): Promise<Gestation> {
  const a = await webDb.animaux.get(g.animal_id);
  return { ...g, id_identification: a?.id_identification, nom: a?.nom };
}

export async function getGestationsEnCours(): Promise<Gestation[]> {
  const rows = await webDb.gestations.where('statut').equals('en_cours').toArray();
  const enriched = await Promise.all(rows.map(withAnimal));
  return enriched.sort((a, b) =>
    (a.date_mise_bas_estimee ?? '').localeCompare(b.date_mise_bas_estimee ?? ''),
  );
}

export async function getGestationsByAnimal(animalId: number): Promise<Gestation[]> {
  return webDb.gestations
    .where('animal_id')
    .equals(animalId)
    .reverse()
    .sortBy('date_fouille');
}

export async function insertGestation(g: Gestation): Promise<number> {
  const dateFouille = new Date(g.date_fouille);
  const moisRestants = 9 - Math.min(g.mois_estimatifs, 9);
  const dateMiseBas = format(addMonths(dateFouille, moisRestants), 'yyyy-MM-dd');

  const id = await webDb.gestations.add({
    animal_id: g.animal_id,
    date_fouille: g.date_fouille,
    mois_estimatifs: g.mois_estimatifs,
    date_mise_bas_estimee: dateMiseBas,
    statut: 'en_cours',
    notes: g.notes,
    created_at: nowIso(),
  });

  await webDb.animaux.update(g.animal_id, { etat: 'gestation', updated_at: nowIso() });
  await recordOutboxWeb('insert', 'gestations', id as number, g);
  return id as number;
}

export async function terminerGestation(id: number, dateMiseBas: string, animalId: number): Promise<void> {
  await webDb.gestations.update(id, { statut: 'terminee', date_mise_bas_reelle: dateMiseBas });
  await webDb.animaux.update(animalId, { etat: 'lactation', updated_at: nowIso() });
  await recordOutboxWeb('update', 'gestations', id, { statut: 'terminee', dateMiseBas, animalId });
}

export async function signalerAvortement(id: number, animalId: number): Promise<void> {
  await webDb.gestations.update(id, { statut: 'avortement' });
  await webDb.animaux.update(animalId, { etat: 'vide', updated_at: nowIso() });
  await recordOutboxWeb('update', 'gestations', id, { statut: 'avortement', animalId });
}
