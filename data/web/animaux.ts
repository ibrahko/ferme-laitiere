import { webDb, nowIso } from './database';
import { recordOutboxWeb } from './outbox';
import type { Animal } from '../models';

async function enrichAnimal(a: Animal): Promise<Animal> {
  const geniteur = a.id_geniteur ? await webDb.animaux.get(a.id_geniteur) : undefined;
  const genitrice = a.id_genitrice ? await webDb.animaux.get(a.id_genitrice) : undefined;
  return {
    ...a,
    id_geniteur_code: geniteur?.id_identification,
    nom_geniteur: geniteur?.nom,
    id_genitrice_code: genitrice?.id_identification,
    nom_genitrice: genitrice?.nom,
  };
}

export async function getAllAnimaux(): Promise<Animal[]> {
  const rows = await webDb.animaux.orderBy('id_identification').toArray();
  return Promise.all(rows.map(enrichAnimal));
}

export async function getAnimalById(id: number): Promise<Animal | null> {
  const a = await webDb.animaux.get(id);
  return a ? enrichAnimal(a) : null;
}

export async function getAnimalByIdentification(code: string): Promise<Animal | null> {
  const a = await webDb.animaux.where('id_identification').equals(code).first();
  return a ?? null;
}

export async function getFemellesEnLactation(): Promise<Animal[]> {
  const all = await webDb.animaux.where('sexe').equals('F').toArray();
  return all
    .filter(a => a.etat === 'lactation')
    .sort((x, y) => x.id_identification.localeCompare(y.id_identification));
}

export async function getFemellesActives(): Promise<Animal[]> {
  const all = await webDb.animaux.where('sexe').equals('F').toArray();
  return all
    .filter(a => a.etat !== 'vendu' && a.etat !== 'mort')
    .sort((x, y) => x.id_identification.localeCompare(y.id_identification));
}

export async function getStatsAnimaux() {
  const all = await webDb.animaux.toArray();
  return {
    total: all.length,
    males: all.filter(a => a.sexe === 'M').length,
    femelles: all.filter(a => a.sexe === 'F').length,
    enLactation: all.filter(a => a.etat === 'lactation').length,
    enGestation: all.filter(a => a.etat === 'gestation').length,
    vide: all.filter(a => a.etat === 'vide').length,
    taries: all.filter(a => a.etat === 'tarie').length,
  };
}

export async function getPhotosAnimal(animalId: number) {
  return webDb.animal_photos
    .where('animal_id')
    .equals(animalId)
    .reverse()
    .sortBy('date_prise');
}

export async function addPhotoAnimal(animalId: number, chemin: string, description?: string) {
  const id = await webDb.animal_photos.add({
    animal_id: animalId,
    chemin_photo: chemin,
    description,
    date_prise: nowIso(),
  });
  await recordOutboxWeb('insert', 'animal_photos', id as number, { animal_id: animalId, chemin_photo: chemin });
  return id as number;
}

export async function deletePhotoAnimal(photoId: number) {
  await webDb.animal_photos.delete(photoId);
  await recordOutboxWeb('delete', 'animal_photos', photoId, {});
}

export async function insertAnimal(a: Animal): Promise<number> {
  const id = await webDb.animaux.add({
    ...a,
    pedigree: a.pedigree ?? 0,
    created_at: nowIso(),
    updated_at: nowIso(),
  });
  await recordOutboxWeb('insert', 'animaux', id as number, a);
  return id as number;
}

export async function updateAnimal(id: number, a: Partial<Animal>): Promise<void> {
  const existing = await webDb.animaux.get(id);
  if (!existing) return;
  const merged = { ...existing, ...a, updated_at: nowIso() };
  await webDb.animaux.put(merged);
  await recordOutboxWeb('update', 'animaux', id, a);
}

export async function updateEtatAnimal(id: number, etat: Animal['etat']): Promise<void> {
  await webDb.animaux.update(id, { etat, updated_at: nowIso() });
  await recordOutboxWeb('update', 'animaux', id, { etat });
}

export async function updatePhotoAnimal(id: number, chemin: string): Promise<void> {
  await webDb.animaux.update(id, { photo_identite: chemin, updated_at: nowIso() });
  await recordOutboxWeb('update', 'animaux', id, { photo_identite: chemin });
}

export async function deleteAnimal(id: number): Promise<void> {
  await webDb.animal_photos.where('animal_id').equals(id).delete();
  await webDb.animaux.delete(id);
  await recordOutboxWeb('delete', 'animaux', id, {});
}
