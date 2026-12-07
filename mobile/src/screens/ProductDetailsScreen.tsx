import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_BASE_URL, COLORS, formatKgs, mobileRequest } from '../api/client';
import { useMobileAuth } from '../context/AuthContext';

export function ProductDetailsScreen({ route, navigation }: any) {
  const { productId } = route.params;
  const { token, user } = useMobileAuth();
  const [product, setProduct] = useState<any>(null);
  const [qrVisible, setQrVisible] = useState(false);

  useEffect(() => {
    mobileRequest<{ product: any }>(`/api/products/${productId}`, { token }).then((res) =>
      setProduct(res.product),
    );
  }, [productId, token]);

  const handleToggleFavorite = async () => {
    if (!token) {
      navigation.navigate('Profile');
      return;
    }
    const res = await mobileRequest<{ isFavorite: boolean }>(`/api/favorites/${productId}`, {
      method: 'POST',
      token,
    });
    setProduct((p: any) => ({ ...p, isFavorite: res.isFavorite }));
  };

  const handleMessageSeller = async () => {
    if (!token) {
      Alert.alert('Sign in required', 'Sign in on the Profile tab to message the seller.');
      navigation.navigate('Profile');
      return;
    }
    const res = await mobileRequest<{ conversation: { id: string } }>('/api/conversations', {
      method: 'POST',
      token,
      body: { productId },
    });
    navigation.navigate('Messages', { conversationId: res.conversation.id });
  };

  if (!product) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: COLORS.textMuted }}>Loading...</Text>
      </View>
    );
  }

  const imageUri = product.images?.[0]
    ? product.images[0].startsWith('http')
      ? product.images[0]
      : `${API_BASE_URL}${product.images[0]}`
    : undefined;

  const qrUri = product.paymentQrUrl
    ? product.paymentQrUrl.startsWith('http')
      ? product.paymentQrUrl
      : `${API_BASE_URL}${product.paymentQrUrl}`
    : undefined;

  const isOwner = user?.id === product.sellerId;
  const isOwnerAdmin = Boolean(
    user && user.role === 'ADMIN' && user.email?.toLowerCase() === 'samatormonaliev@gmail.com',
  );

  const handleDeleteListing = () => {
    if (!token) return;
    Alert.alert('Delete Listing', 'Remove this listing from the marketplace?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const endpoint =
            isOwnerAdmin && !isOwner
              ? `/api/admin/products/${productId}`
              : `/api/products/${productId}`;
          await mobileRequest(endpoint, { method: 'DELETE', token });
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.imageWrap}>
        {imageUri ? <Image source={{ uri: imageUri }} style={styles.image} /> : null}
      </View>

      <Text style={styles.meta}>
        {product.city} · {product.locationDetail} · {product.condition}
      </Text>
      <Text style={styles.title}>{product.title}</Text>
      <Text style={styles.price}>{formatKgs(product.priceKgs)}</Text>
      <Text style={styles.desc}>{product.description}</Text>

      {product.seller && (
        <View style={styles.sellerBox}>
          <Text style={styles.sellerName}>
            {product.seller.name} {product.seller.isStudentVerified ? '✓ Verified Student' : ''}
          </Text>
          <Text style={styles.meta}>{product.seller.university || product.seller.city}</Text>
        </View>
      )}

      {qrUri && product.status === 'ACTIVE' && (
        <TouchableOpacity style={styles.qrBtn} onPress={() => setQrVisible(true)}>
          <Text style={styles.qrBtnText}>Buy via Payment QR</Text>
        </TouchableOpacity>
      )}

      {user?.id !== product.sellerId && product.status === 'ACTIVE' && (
        <TouchableOpacity style={styles.primaryBtn} onPress={handleMessageSeller}>
          <Text style={styles.primaryBtnText}>Message Seller</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.secondaryBtn} onPress={handleToggleFavorite}>
        <Text style={styles.secondaryBtnText}>
          {product.isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
        </Text>
      </TouchableOpacity>

      {(isOwnerAdmin || isOwner) && (
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteListing}>
          <Text style={styles.deleteBtnText}>Delete Listing</Text>
        </TouchableOpacity>
      )}

      <Modal visible={qrVisible} transparent animationType="fade" onRequestClose={() => setQrVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pay Seller via QR</Text>
            <Text style={styles.meta}>Scan with MBank, O!Money, Optima24, or Elcart</Text>
            {qrUri && (
              <View style={styles.qrFrame}>
                <Image source={{ uri: qrUri }} style={styles.qrImg} resizeMode="contain" />
              </View>
            )}
            <Text style={styles.price}>{formatKgs(product.priceKgs)}</Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setQrVisible(false)}>
              <Text style={styles.secondaryBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 12 },
  imageWrap: { aspectRatio: 4 / 3, borderRadius: 12, backgroundColor: COLORS.surface, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  meta: { color: COLORS.textMuted, fontSize: 12 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  price: { color: COLORS.emerald, fontSize: 22, fontWeight: '700' },
  desc: { color: '#D1D5DB', fontSize: 15, lineHeight: 22 },
  sellerBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  sellerName: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  primaryBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: { color: COLORS.bg, fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  qrBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#FACC15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrBtnText: { color: '#080D0B', fontSize: 15, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  qrFrame: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12 },
  qrImg: { width: 200, height: 200 },
  deleteBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: { color: '#EF4444', fontSize: 14, fontWeight: '600' },
});
