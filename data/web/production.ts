import { webDb, nowIso } from './database';
import { recordOutboxWeb } from './outbox';
import type { CampagneTraite, Traite, LactationPeriode, LigneJour } from '../models';

export async function getCampagnesDuJour(date: string): Promise<CampagneTraite[]> {
  return webDb.campagnes_traite.where('date').equals(date).sortBy('periode');
}

export async function getCampagneById(id: number): Promise<CampagneTraite | null> {
  return (await webDb.campagnes_traite.get(id)) ?? null;
}

export async function getTraitesByCampagne(campagneId: number): Promise<Traite[]> {
  const traites = await webDb.traites.where('campagne_id').equals(campagneId).toArray();
  return Promise.all(
    traites.map(async t => {
      const a = await webDb.animaux.get(t.animal_id);
      return { ...t, id_identification: a?.id_identification, nom: a?.nom };
    }),
  );
}

export async function saveCampagneTraite(
  date: string,
  periode: 'matin' | 'soir',
  traites: { animal_id: number; quantite_litres: number }[],
  notes?: string,
): Promise<number> {
  let campagne = await webDb.campagnes_traite
    .where('[date+periode]')
    .equals([date, periode])
    .first();

  if (!campagne) {
    const id = await webDb.campagnes_traite.add({
      date,
      periode,
      notes,
      total_litres: 0,
      created_at: nowIso(),
    });
    campagne = (await webDb.campagnes_traite.get(id as number))!;
  } else if (notes !== undefined) {
    await webDb.campagnes_traite.update(campagne.id!, { notes });
  }

  const campagneId = campagne.id!;
  await webDb.traites.where('campagne_id').equals(campagneId).delete();

  let total = 0;
  for (const t of traites) {
    if (t.quantite_litres > 0) {
      await webDb.traites.add({
        campagne_id: campagneId,
        animal_id: t.animal_id,
        quantite_litres: t.quantite_litres,
      });
      total += t.quantite_litres;
    }
  }

  await webDb.campagnes_traite.update(campagneId, { total_litres: total });
  await recordOutboxWeb('update', 'campagnes_traite', campagneId, { date, periode, traites, notes, total_litres: total });
  return campagneId;
}

export async function getHistoriqueProduction(days = 30) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().split('T')[0];
  const campagnes = await webDb.campagnes_traite.filter(c => c.date >= cutoffStr).toArray();
  const byDate = new Map<string, number>();
  for (const c of campagnes) {
    byDate.set(c.date, (byDate.get(c.date) ?? 0) + (c.total_litres ?? 0));
  }
  return Array.from(byDate.entries())
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getProductionParAnimal(animalId: number, limit = 30) {
  const traites = await webDb.traites.where('animal_id').equals(animalId).toArray();
  const rows: { date: string; periode: string; quantite_litres: number }[] = [];
  for (const t of traites) {
    const c = await webDb.campagnes_traite.get(t.campagne_id);
    if (c) rows.push({ date: c.date, periode: c.periode, quantite_litres: t.quantite_litres });
  }
  return rows
    .sort((a, b) => b.date.localeCompare(a.date) || b.periode.localeCompare(a.periode))
    .slice(0, limit);
}

export async function getTotalProductionMois(annee: number, mois: number): Promise<number> {
  const prefix = `${annee}-${String(mois).padStart(2, '0')}`;
  const campagnes = await webDb.campagnes_traite.filter(c => c.date.startsWith(prefix)).toArray();
  return campagnes.reduce((s, c) => s + (c.total_litres ?? 0), 0);
}

function buildPeriode(numero: number, jours: LigneJour[]): LactationPeriode {
  const total = jours.reduce((s, j) => s + j.quantite_litres, 0);
  return {
    numero,
    dateDebut: jours[0].date,
    dateFin: jours[jours.length - 1].date,
    totalLitres: total,
    nbJours: jours.length,
    moyenneParJour: total / jours.length,
    jours,
  };
}

export async function getLactationPeriodesByAnimal(animalId: number): Promise<LactationPeriode[]> {
  const traites = await webDb.traites.where('animal_id').equals(animalId).toArray();
  const byDate = new Map<string, number>();
  for (const t of traites) {
    const c = await webDb.campagnes_traite.get(t.campagne_id);
    if (!c) continue;
    byDate.set(c.date, (byDate.get(c.date) ?? 0) + t.quantite_litres);
  }
  const rows = Array.from(byDate.entries())
    .map(([date, quantite_litres]) => ({ date, quantite_litres }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (rows.length === 0) return [];

  const periodes: LactationPeriode[] = [];
  let current: LigneJour[] = [rows[0]];

  for (let i = 1; i < rows.length; i++) {
    const gap = (new Date(rows[i].date).getTime() - new Date(rows[i - 1].date).getTime()) / 86400000;
    if (gap > 30) {
      periodes.push(buildPeriode(periodes.length + 1, current));
      current = [];
    }
    current.push(rows[i]);
  }
  if (current.length > 0) periodes.push(buildPeriode(periodes.length + 1, current));
  return periodes;
}
