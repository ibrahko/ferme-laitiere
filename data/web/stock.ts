import { webDb, nowIso } from './database';
import { recordOutboxWeb } from './outbox';
import type { Aliment, MouvementStock } from '../models';

export async function getAllAliments(): Promise<Aliment[]> {
  return webDb.aliments.orderBy('nom').toArray();
}

export async function getRecentMouvements(limit = 20): Promise<MouvementStock[]> {
  return getMouvementsRecents(limit);
}

export async function getAlimentsEnAlerte(): Promise<Aliment[]> {
  const all = await getAllAliments();
  return all.filter(a => a.quantite_stock <= a.seuil_alerte).sort((x, y) => x.nom.localeCompare(y.nom));
}

export async function insertAliment(a: Aliment): Promise<number> {
  const id = await webDb.aliments.add({
    ...a,
    prix_unitaire: a.prix_unitaire ?? 0,
  });
  await recordOutboxWeb('insert', 'aliments', id as number, a);
  return id as number;
}

export async function enregistrerMouvement(mvt: MouvementStock): Promise<void> {
  const aliment = await webDb.aliments.get(mvt.aliment_id);
  if (!aliment) throw new Error('Aliment introuvable');

  const id = await webDb.mouvements_stock.add({
    ...mvt,
    date: nowIso(),
    created_at: nowIso(),
  });

  const newStock =
    mvt.type_mvt === 'entree'
      ? aliment.quantite_stock + mvt.quantite
      : Math.max(0, aliment.quantite_stock - mvt.quantite);

  await webDb.aliments.update(mvt.aliment_id, { quantite_stock: newStock });
  await recordOutboxWeb('insert', 'mouvements_stock', id as number, mvt);
}

export async function getMouvementsRecents(limit = 30): Promise<MouvementStock[]> {
  const mvts = await webDb.mouvements_stock.orderBy('created_at').reverse().limit(limit).toArray();
  return Promise.all(
    mvts.map(async m => {
      const a = await webDb.aliments.get(m.aliment_id);
      return { ...m, nom_aliment: a?.nom, unite: a?.unite };
    }),
  );
}

export async function syncStockAlertFlags(): Promise<{
  newlyInAlert: Aliment[];
  clearedFromAlert: number[];
}> {
  const newlyInAlert: Aliment[] = [];
  const clearedFromAlert: number[] = [];

  for (const a of await getAllAliments()) {
    if (!a.id) continue;
    const isLow = a.quantite_stock <= a.seuil_alerte;
    const row = await webDb.stock_notif_flags.get(a.id);
    const wasLow = row?.en_alerte === 1;

    if (isLow && !wasLow) {
      newlyInAlert.push(a);
      await webDb.stock_notif_flags.put({ aliment_id: a.id, en_alerte: 1 });
    } else if (!isLow && wasLow) {
      clearedFromAlert.push(a.id);
      await webDb.stock_notif_flags.put({ aliment_id: a.id, en_alerte: 0 });
    } else if (!row) {
      await webDb.stock_notif_flags.put({ aliment_id: a.id, en_alerte: isLow ? 1 : 0 });
    }
  }

  return { newlyInAlert, clearedFromAlert };
}
