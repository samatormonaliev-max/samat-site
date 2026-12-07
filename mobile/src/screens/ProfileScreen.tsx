import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../api/client';
import { useMobileAuth } from '../context/AuthContext';

export function ProfileScreen() {
  const { user, signIn, register, signOut } = useMobileAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bishkek');
  const [university, setUniversity] = useState('');

  const handleAuth = async () => {
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await register({ name, email, password, city, university });
      }
    } catch (err: any) {
      Alert.alert('Authentication failed', err.message || 'Check credentials');
    }
  };

  if (!user) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
        {mode === 'register' && (
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Full Name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        )}
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="Email"
          placeholderTextColor={COLORS.textMuted}
          style={styles.input}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Password"
          placeholderTextColor={COLORS.textMuted}
          style={styles.input}
        />
        {mode === 'register' && (
          <>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="City (Bishkek, Osh, Karakol)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
            <TextInput
              value={university}
              onChangeText={setUniversity}
              placeholder="University (optional)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
          </>
        )}
        <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth}>
          <Text style={styles.primaryText}>
            {mode === 'login' ? 'Sign In' : 'Register'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
          <Text style={styles.switchText}>
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{user.name}</Text>
        <Text style={styles.meta}>
          {user.email} · {user.city}
        </Text>
        <Text style={styles.badge}>
          {user.isStudentVerified ? '✓ Verified Student' : 'Standard Account'}
        </Text>
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
          <Text style={{ color: COLORS.danger, fontWeight: '600' }}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, gap: 12 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  meta: { color: COLORS.textMuted, fontSize: 14 },
  badge: { color: COLORS.emerald, fontSize: 14, fontWeight: '600' },
  input: {
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.text,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryText: { color: COLORS.bg, fontSize: 15, fontWeight: '700' },
  switchText: { color: COLORS.emerald, textAlign: 'center', marginTop: 8 },
  signOutBtn: {
    marginTop: 16,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
