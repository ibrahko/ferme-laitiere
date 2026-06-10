import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, Alert, Modal, Dimensions, TextInput,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  getAnimalById, getPhotosAnimal, addPhotoAnimal,
  deletePhotoAnimal, updatePhotoAnimal,
  Animal, AnimalPhoto,
} from '@/data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const THUMB_SIZE = (SCREEN_W - Spacing.md * 2 - Spacing.sm * 2) / 3;

export default function PhotosAnimalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const animalId = parseInt(id);

  const [animal, setAnimal]     = useState<Animal | null>(null);
  const [photos, setPhotos]     = useState<AnimalPhoto[]>([]);
  const [loading, setLoading]   = useState(false);

  // Plein écran
  const [fullscreen, setFullscreen] = useState<AnimalPhoto | null>(null);

  // Modal ajout description
  const [modalVisible, setModalVisible]   = useState(false);
  const [pendingUri, setPendingUri]       = useState<string | null>(null);
  const [description, setDescription]    = useState('');

  const loadData = useCallback(async () => {
    setAnimal(await getAnimalById(animalId));
    setPhotos(await getPhotosAnimal(animalId));
  }, [animalId]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  // ─── Permissions & prise de photo ─────────────────────────────────

  const demanderPermissionCamera = async (): Promise<boolean> => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission refusée',
        'L\'accès à la caméra est nécessaire pour prendre une photo.',
      );
      return false;
    }
    return true;
  };

  const demanderPermissionGalerie = async (): Promise<boolean> => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission refusée',
        'L\'accès à la galerie est nécessaire pour choisir une photo.',
      );
      return false;
    }
    return true;
  };

  const ouvrirCamera = async (pourIdentite = false) => {
    const ok = await demanderPermissionCamera();
    if (!ok) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: pourIdentite ? [1, 1] : [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      if (pourIdentite) {
        sauvegarderPhotoIdentite(uri);
      } else {
        setPendingUri(uri);
        setDescription('');
        setModalVisible(true);
      }
    }
  };

  const ouvrirGalerie = async (pourIdentite = false) => {
    const ok = await demanderPermissionGalerie();
    if (!ok) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: pourIdentite ? [1, 1] : [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      if (pourIdentite) {
        sauvegarderPhotoIdentite(uri);
      } else {
        setPendingUri(uri);
        setDescription('');
        setModalVisible(true);
      }
    }
  };

  // ─── Sauvegarde ───────────────────────────────────────────────────

  const sauvegarderPhotoIdentite = async (uri: string) => {
    setLoading(true);
    try {
      await updatePhotoAnimal(animalId, uri);
      await loadData();
      Alert.alert('✅ Photo d\'identité mise à jour');
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder la photo.');
    } finally {
      setLoading(false);
    }
  };

  const confirmerAjoutPhoto = async () => {
    if (!pendingUri) return;
    setLoading(true);
    try {
      await addPhotoAnimal(animalId, pendingUri, description || undefined);
      await loadData();
      setModalVisible(false);
      setPendingUri(null);
      setDescription('');
    } catch {
      Alert.alert('Erreur', 'Impossible d\'ajouter la photo.');
    } finally {
      setLoading(false);
    }
  };

  const supprimerPhoto = (photo: AnimalPhoto) => {
    Alert.alert(
      'Supprimer la photo',
      'Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await deletePhotoAnimal(photo.id!);
            setFullscreen(null);
            await loadData();
          },
        },
      ],
    );
  };

  // ─── Menu source photo ────────────────────────────────────────────

  const menuSource = (pourIdentite = false) => {
    Alert.alert(
      pourIdentite ? 'Photo d\'identité' : 'Ajouter une photo',
      'Choisir la source',
      [
        { text: '📷 Appareil photo', onPress: () => ouvrirCamera(pourIdentite) },
        { text: '🖼️ Galerie', onPress: () => ouvrirGalerie(pourIdentite) },
        { text: 'Annuler', style: 'cancel' },
      ],
    );
  };

  if (!animal) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            📸 {animal.nom ?? animal.id_identification}
          </Text>
          <Text style={styles.headerSub}>Photos</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>

        {/* ══ SECTION PHOTO D'IDENTITÉ ══ */}
        <Text style={styles.sectionLabel}>PHOTO D'IDENTITÉ</Text>

        <View style={[styles.identiteCard, Shadows.sm]}>
          {/* Avatar */}
          <TouchableOpacity
            style={styles.avatarWrap}
            onPress={() => menuSource(true)}
            activeOpacity={0.85}
          >
            {animal.photo_identite ? (
              <Image
                source={{ uri: animal.photo_identite }}
                style={styles.avatar}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={{ fontSize: 52 }}>🐄</Text>
              </View>
            )}
            {/* Badge modifier */}
            <View style={styles.avatarBadge}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>

          <View style={{ flex: 1, gap: Spacing.sm }}>
            <Text style={styles.identiteNom}>
              {animal.nom ?? animal.id_identification}
            </Text>
            <Text style={styles.identiteSub}>
              {animal.race ?? 'Race inconnue'} · {animal.sexe === 'F' ? 'Femelle' : 'Mâle'}
            </Text>
            <View style={styles.identiteBtns}>
              <TouchableOpacity
                style={styles.identiteBtn}
                onPress={() => ouvrirCamera(true)}
              >
                <Ionicons name="camera-outline" size={15} color={Colors.primary} />
                <Text style={styles.identiteBtnText}>Caméra</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.identiteBtn}
                onPress={() => ouvrirGalerie(true)}
              >
                <Ionicons name="images-outline" size={15} color={Colors.primary} />
                <Text style={styles.identiteBtnText}>Galerie</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ══ SECTION GALERIE D'ÉVOLUTION ══ */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>GALERIE D'ÉVOLUTION</Text>
          <Text style={styles.sectionCount}>{photos.length} photo{photos.length !== 1 ? 's' : ''}</Text>
        </View>

        {/* Bouton ajouter */}
        <TouchableOpacity
          style={[styles.addBtn, Shadows.sm]}
          onPress={() => menuSource(false)}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
          <Text style={styles.addBtnText}>Ajouter une photo</Text>
        </TouchableOpacity>

        {/* Grille de photos */}
        {photos.length === 0 ? (
          <View style={styles.emptyGalerie}>
            <Text style={{ fontSize: 40 }}>🖼️</Text>
            <Text style={styles.emptyTitle}>Aucune photo</Text>
            <Text style={styles.emptyText}>
              Documentez l'évolution de {animal.nom ?? 'cet animal'} au fil du temps.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {photos.map(p => (
              <TouchableOpacity
                key={p.id}
                style={[styles.thumb, Shadows.sm]}
                onPress={() => setFullscreen(p)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: p.chemin_photo }}
                  style={styles.thumbImg}
                  resizeMode="cover"
                />
                {p.description && (
                  <View style={styles.thumbOverlay}>
                    <Text style={styles.thumbDesc} numberOfLines={2}>
                      {p.description}
                    </Text>
                  </View>
                )}
                {p.date_prise && (
                  <View style={styles.thumbDate}>
                    <Text style={styles.thumbDateText}>
                      {formatDateCourte(p.date_prise)}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ══ MODAL DESCRIPTION ══ */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>📝 Description (optionnel)</Text>

            {pendingUri && (
              <Image
                source={{ uri: pendingUri }}
                style={styles.modalPreview}
                resizeMode="cover"
              />
            )}

            <TextInput
              style={styles.modalInput}
              value={description}
              onChangeText={setDescription}
              placeholder="Ex : Après vêlage, poids estimé 420 kg..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              autoFocus
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalBtnSecondary}
                onPress={() => {
                  setModalVisible(false);
                  setPendingUri(null);
                }}
              >
                <Text style={styles.modalBtnSecondaryText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnPrimary}
                onPress={confirmerAjoutPhoto}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.modalBtnPrimaryText}>Ajouter</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ══ MODAL PLEIN ÉCRAN ══ */}
      <Modal
        visible={!!fullscreen}
        transparent
        animationType="fade"
        onRequestClose={() => setFullscreen(null)}
      >
        <View style={styles.fullscreenOverlay}>
          {/* Bouton fermer */}
          <TouchableOpacity
            style={styles.fullscreenClose}
            onPress={() => setFullscreen(null)}
          >
            <Ionicons name="close" size={26} color="#fff" />
          </TouchableOpacity>

          {/* Bouton supprimer */}
          <TouchableOpacity
            style={styles.fullscreenDelete}
            onPress={() => fullscreen && supprimerPhoto(fullscreen)}
          >
            <Ionicons name="trash-outline" size={22} color="#fff" />
          </TouchableOpacity>

          {/* Photo */}
          {fullscreen && (
            <>
              <Image
                source={{ uri: fullscreen.chemin_photo }}
                style={styles.fullscreenImg}
                resizeMode="contain"
              />
              {/* Infos bas */}
              {(fullscreen.description || fullscreen.date_prise) && (
                <View style={styles.fullscreenInfo}>
                  {fullscreen.date_prise && (
                    <Text style={styles.fullscreenDate}>
                      📅 {formatDateComplete(fullscreen.date_prise)}
                    </Text>
                  )}
                  {fullscreen.description && (
                    <Text style={styles.fullscreenDesc}>
                      {fullscreen.description}
                    </Text>
                  )}
                </View>
              )}
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

// ─── Helpers dates ─────────────────────────────────────────

function formatDateCourte(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function formatDateComplete(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', {
    weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ─── Styles ───────────────────────────────────────────────

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: Colors.bg },
  centered:       { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn:        { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle:    { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  headerSub:      { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  body:           { padding: Spacing.md, gap: Spacing.sm },
  sectionHeader:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.sm },
  sectionLabel: {
    fontSize: Fonts.sizes.xs, fontFamily: 'Nunito-Bold',
    color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6,
  },
  sectionCount:   { fontSize: Fonts.sizes.xs, color: Colors.textFaint, fontFamily: 'Inter-Regular' },

  // ── Identité ──
  identiteCard: {
    flexDirection: 'row', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, alignItems: 'center',
  },
  avatarWrap:     { position: 'relative' },
  avatar:         { width: 90, height: 90, borderRadius: Radius.lg },
  avatarPlaceholder: {
    width: 90, height: 90, borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute', bottom: -4, right: -4,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.surface,
  },
  identiteNom:    { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  identiteSub:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  identiteBtns:   { flexDirection: 'row', gap: Spacing.sm, marginTop: 4 },
  identiteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: Radius.full, borderWidth: 1,
    borderColor: Colors.primary, backgroundColor: Colors.primaryLight,
  },
  identiteBtnText: { fontSize: Fonts.sizes.xs, color: Colors.primary, fontFamily: 'Inter-SemiBold' },

  // ── Ajouter ──
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingVertical: 14, borderWidth: 1.5,
    borderColor: Colors.primary, borderStyle: 'dashed',
  },
  addBtnText:     { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.primary },

  // ── Grille ──
  grid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  thumb: {
    width: THUMB_SIZE, height: THUMB_SIZE,
    borderRadius: Radius.md, overflow: 'hidden',
    position: 'relative',
  },
  thumbImg:       { width: '100%', height: '100%' },
  thumbOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.55)', padding: 4,
  },
  thumbDesc:      { fontSize: 9, color: '#fff', fontFamily: 'Inter-Regular' },
  thumbDate: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4,
  },
  thumbDateText:  { fontSize: 9, color: '#fff', fontFamily: 'Inter-Medium' },

  // ── Empty ──
  emptyGalerie: {
    alignItems: 'center', paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle:     { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptyText: {
    fontSize: Fonts.sizes.sm, color: Colors.textMuted,
    fontFamily: 'Inter-Regular', textAlign: 'center', maxWidth: 280,
  },

  // ── Modal description ──
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl, padding: Spacing.lg, gap: Spacing.md,
  },
  modalTitle:     { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  modalPreview: {
    width: '100%', height: 180, borderRadius: Radius.md,
    backgroundColor: Colors.bg,
  },
  modalInput: {
    backgroundColor: Colors.bg, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.sm, fontSize: Fonts.sizes.sm,
    fontFamily: 'Inter-Regular', color: Colors.text,
    minHeight: 80, textAlignVertical: 'top',
  },
  modalBtns:      { flexDirection: 'row', gap: Spacing.sm },
  modalBtnSecondary: {
    flex: 1, alignItems: 'center', paddingVertical: 13,
    borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border,
  },
  modalBtnSecondaryText: { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  modalBtnPrimary: {
    flex: 1, alignItems: 'center', paddingVertical: 13,
    borderRadius: Radius.md, backgroundColor: Colors.primary,
  },
  modalBtnPrimaryText: { fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', color: '#fff' },

  // ── Plein écran ──
  fullscreenOverlay: {
    flex: 1, backgroundColor: '#000',
    alignItems: 'center', justifyContent: 'center',
  },
  fullscreenClose: {
    position: 'absolute', top: 52, left: 20,
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center', zIndex: 10,
  },
  fullscreenDelete: {
    position: 'absolute', top: 52, right: 20,
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,50,50,0.3)',
    alignItems: 'center', justifyContent: 'center', zIndex: 10,
  },
  fullscreenImg:  { width: SCREEN_W, height: SCREEN_H * 0.75 },
  fullscreenInfo: {
    position: 'absolute', bottom: 60, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: Spacing.md, gap: 6,
  },
  fullscreenDate: { fontSize: Fonts.sizes.xs, color: 'rgba(255,255,255,0.7)', fontFamily: 'Inter-Regular' },
  fullscreenDesc: { fontSize: Fonts.sizes.sm, color: '#fff', fontFamily: 'Inter-Medium' },
});