import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, formatKgs, mobileRequest } from '../api/client';
import { useMobileAuth } from '../context/AuthContext';

export function FavoritesScreen({ navigation }: any) {
  const { token } = useMobileAuth();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    if (!token) return;
    mobileRequest<{ products: any[] }>('/api/favorites', { token }).then((r) => setItems(r.products));
  }, [token]);

  if (!token) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Sign in on the Profile tab to view saved favorites.</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 14, gap: 10 }}
      data={items}
      keyExtractor={(i) => i.id}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No saved favorites yet.</Text>
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('ProductDetails', { productId: item.id })}
        >
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.price}>{formatKgs(item.priceKgs)}</Text>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  empty: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { color: COLORS.textMuted, textAlign: 'center' },
  card: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  title: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  price: { color: COLORS.emerald, fontSize: 14, fontWeight: '700' },
});
