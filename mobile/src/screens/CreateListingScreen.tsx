import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { COLORS, formatKgs, mobileRequest } from '../api/client';
import { useMobileAuth } from '../context/AuthContext';

export function CreateListingScreen({ navigation }: any) {
  const { token } = useMobileAuth();
  const [step, setStep] = useState(1);
  const [images, setImages] = useState<{ localUri: string; remoteUrl: string }[]>([]);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceKgs, setPriceKgs] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics');
  const [condition, setCondition] = useState<'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR'>('LIKE_NEW');
  const [city, setCity] = useState('Bishkek');
  const [locationDetail, setLocationDetail] = useState('');
  const [paymentQrUrl, setPaymentQrUrl] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const compressAndUpload = async (uri: string) => {
    if (!token) {
      Alert.alert('Sign in required', 'Sign in on the Profile tab first.');
      return;
    }
    setUploading(true);
    try {
      const manipulated = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1280 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      const dataUrl = `data:image/jpeg;base64,${manipulated.base64}`;
      const res = await mobileRequest<{ url: string }>('/api/uploads', {
        method: 'POST',
        token,
        body: { dataUrl },
      });
      setImages((prev) => [...prev, { localUri: manipulated.uri, remoteUrl: res.url }]);
      setStep(2);
    } catch (err: any) {
      Alert.alert('Upload failed', err.message || 'Could not upload photo');
    } finally {
      setUploading(false);
    }
  };

  const openCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Camera permission is needed to take listing photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.9 });
    if (!result.canceled && result.assets[0]) {
      await compressAndUpload(result.assets[0].uri);
    }
  };

  const openGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Photo library permission is needed.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      selectionLimit: 6 - images.length,
      quality: 0.9,
    });
    if (!result.canceled) {
      for (const asset of result.assets) {
        await compressAndUpload(asset.uri);
      }
    }
  };

  const publish = async () => {
    if (!token) return;
    setPublishing(true);
    try {
      const res = await mobileRequest<{ product: { id: string } }>('/api/products', {
        method: 'POST',
        token,
        body: {
          title,
          description,
          priceKgs: Number(priceKgs),
          categorySlug,
          condition,
          city,
          locationDetail: locationDetail || city,
          images: images.map((i) => i.remoteUrl),
          paymentQrUrl,
          autoRotate: true,
        },
      });
      navigation.navigate('ProductDetails', { productId: res.product.id });
    } catch (err: any) {
      Alert.alert('Publish error', err.message || 'Check all required fields');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Publish Listing · Step {step} of 5</Text>

      {(step === 1 || step === 2) && (
        <View style={styles.card}>
          <TouchableOpacity style={styles.actionBtn} onPress={openCamera}>
            <Text style={styles.actionText}>Take Photo with Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={openGallery}>
            <Text style={styles.outlineText}>Select Photos from Gallery</Text>
          </TouchableOpacity>
          {uploading && <ActivityIndicator color={COLORS.emerald} />}
          <View style={styles.thumbGrid}>
            {images.map((img) => (
              <Image key={img.remoteUrl} source={{ uri: img.localUri }} style={styles.thumb} />
            ))}
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(3)}>
            <Text style={styles.primaryText}>Continue to Details</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 3 && (
        <View style={styles.card}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Product Title"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <TextInput
            value={priceKgs}
            onChangeText={setPriceKgs}
            keyboardType="numeric"
            placeholder="Price (KGS)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="City (e.g. Bishkek)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <TextInput
            value={locationDetail}
            onChangeText={setLocationDetail}
            placeholder="Campus / Neighborhood"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            placeholder="Describe condition, specs, and meetup spot..."
            placeholderTextColor={COLORS.textMuted}
            style={[styles.input, { height: 100, textAlignVertical: 'top', paddingTop: 10 }]}
          />
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={async () => {
              if (!token) {
                Alert.alert('Sign in required', 'Sign in on the Profile tab first.');
                return;
              }
              const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
              if (!perm.granted) return;
              const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.95 });
              if (!result.canceled && result.assets[0]) {
                setUploading(true);
                try {
                  const manipulated = await ImageManipulator.manipulateAsync(
                    result.assets[0].uri,
                    [{ resize: { width: 900 } }],
                    { compress: 0.92, format: ImageManipulator.SaveFormat.JPEG, base64: true },
                  );
                  const res = await mobileRequest<{ url: string }>('/api/uploads', {
                    method: 'POST',
                    token,
                    body: { dataUrl: `data:image/jpeg;base64,${manipulated.base64}` },
                  });
                  setPaymentQrUrl(res.url);
                } finally {
                  setUploading(false);
                }
              }
            }}
          >
            <Text style={styles.actionText}>
              {paymentQrUrl ? 'Payment QR Attached (Replace)' : 'Upload Payment QR (MBank / O!Money)'}
            </Text>
          </TouchableOpacity>
          <View style={styles.row}>
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setStep(2)}>
              <Text style={styles.outlineText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(4)}>
              <Text style={styles.primaryText}>Preview Listing</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {(step === 4 || step === 5) && (
        <View style={styles.card}>
          <Text style={styles.previewTitle}>{title || 'Untitled Listing'}</Text>
          <Text style={styles.previewPrice}>{formatKgs(Number(priceKgs || 0))}</Text>
          <Text style={styles.previewMeta}>
            {categorySlug} · {condition} · {city}
          </Text>
          <Text style={styles.previewDesc}>{description}</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setStep(3)}>
              <Text style={styles.outlineText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.primaryBtn}
              disabled={publishing}
              onPress={publish}
            >
              <Text style={styles.primaryText}>{publishing ? 'Publishing...' : 'Publish Now'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14 },
  heading: { color: COLORS.text, fontSize: 20, fontWeight: '700' },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  actionBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#17231E',
    borderWidth: 1,
    borderColor: COLORS.emerald,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: { color: COLORS.emerald, fontWeight: '600' },
  outlineBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlineText: { color: COLORS.text, fontWeight: '600' },
  primaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryText: { color: COLORS.bg, fontWeight: '700' },
  thumbGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 84, height: 64, borderRadius: 8 },
  input: {
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.text,
  },
  row: { flexDirection: 'row', gap: 10 },
  previewTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  previewPrice: { color: COLORS.emerald, fontSize: 18, fontWeight: '700' },
  previewMeta: { color: COLORS.textMuted, fontSize: 12 },
  previewDesc: { color: '#D1D5DB', fontSize: 14 },
});
