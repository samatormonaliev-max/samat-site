import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_BASE_URL, COLORS, formatKgs, mobileRequest } from '../api/client';

export function HomeScreen({ navigation }: any) {
  const [products, setProducts] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = async () => {
    setRefreshing(true);
    try {
      const res = await mobileRequest<{ products: any[] }>('/api/products?sort=newest');
      setProducts(res.products);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const resolveImage = (uri?: string) => {
    if (!uri) return undefined;
    return uri.startsWith('http') ? uri : `${API_BASE_URL}${uri}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>StudentMarket KG</Text>
        <Text style={styles.subtitle}>Bishkek · Osh · Karakol · Campus Verified</Text>
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search laptops, books, phones..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
            onSubmitEditing={() => navigation.navigate('Catalog', { initialQuery: query })}
          />
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={() => navigation.navigate('Catalog', { initialQuery: query })}
          >
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadProducts} tintColor={COLORS.emerald} />
        }
        renderItem={({ item }) => {
          const img = resolveImage(item.images?.[0]);
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('ProductDetails', { productId: item.id })}
            >
              <View style={styles.imageBox}>
                {img ? (
                  <Image source={{ uri: img }} style={styles.image} />
                ) : (
                  <Text style={styles.fallbackText}>{item.categorySlug}</Text>
                )}
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.city} · {item.condition}
                </Text>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.price}>{formatKgs(item.priceKgs)}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  brand: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2, marginBottom: 12 },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchInput: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.text,
  },
  searchBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    justifyContent: 'center',
  },
  searchBtnText: { color: COLORS.bg, fontWeight: '700', fontSize: 13 },
  list: { padding: 12 },
  row: { justifyContent: 'space-between', marginBottom: 12 },
  card: {
    width: '48.5%',
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  imageBox: {
    aspectRatio: 4 / 3,
    backgroundColor: '#0D1411',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: { width: '100%', height: '100%' },
  fallbackText: { color: COLORS.emerald, fontSize: 12 },
  cardBody: { padding: 10, gap: 4 },
  meta: { color: COLORS.textMuted, fontSize: 11 },
  title: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  price: { color: COLORS.emerald, fontSize: 14, fontWeight: '700' },
});
