import React, { useEffect, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, formatKgs, mobileRequest } from '../api/client';
import { useMobileAuth } from '../context/AuthContext';

export function MessagesScreen({ route }: any) {
  const { token, user, socket } = useMobileAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string | null>(route?.params?.conversationId || null);
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!token) return;
    mobileRequest<{ conversations: any[] }>('/api/conversations', { token }).then((r) => {
      setConversations(r.conversations);
      if (!activeId && r.conversations[0]) {
        setActiveId(r.conversations[0].id);
      }
    });
  }, [token]);

  useEffect(() => {
    if (!token || !activeId) return;
    mobileRequest<{ messages: any[] }>(`/api/conversations/${activeId}/messages`, { token }).then(
      (r) => setMessages(r.messages),
    );
    socket?.emit('conversation:join', activeId);
  }, [activeId, token, socket]);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg: any) => {
      if (msg.conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    };
    socket.on('message:new', handler);
    return () => {
      socket.off('message:new', handler);
    };
  }, [socket, activeId]);

  const send = () => {
    if (!draft.trim() || !activeId || !socket) return;
    socket.emit('message:send', { conversationId: activeId, text: draft }, (ack: any) => {
      if (ack?.ok && ack.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === ack.message.id) ? prev : [...prev, ack.message],
        );
        setDraft('');
      }
    });
  };

  if (!token || !user) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Sign in on Profile to access real-time messages.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!activeId ? (
        <FlatList
          data={conversations}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          ListEmptyComponent={<Text style={styles.emptyText}>No conversations yet.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.threadCard} onPress={() => setActiveId(item.id)}>
              <Text style={styles.threadTitle}>{item.otherParticipant.name}</Text>
              <Text style={styles.threadSub}>
                {item.productTitle} · {formatKgs(item.productPriceKgs)}
              </Text>
            </TouchableOpacity>
          )}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <TouchableOpacity style={styles.backBar} onPress={() => setActiveId(null)}>
            <Text style={{ color: COLORS.emerald, fontWeight: '600' }}>← All Conversations</Text>
          </TouchableOpacity>
          <FlatList
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={{ padding: 14, gap: 8 }}
            renderItem={({ item }) => {
              const mine = item.senderId === user.id;
              return (
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text style={{ color: mine ? COLORS.bg : COLORS.text }}>{item.text}</Text>
                </View>
              );
            }}
          />
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={send}>
              <Text style={{ color: COLORS.bg, fontWeight: '700' }}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  empty: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { color: COLORS.textMuted, textAlign: 'center' },
  threadCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  threadTitle: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  threadSub: { color: COLORS.emerald, fontSize: 12, marginTop: 2 },
  backBar: { padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  bubble: { maxWidth: '78%', padding: 10, borderRadius: 12 },
  mine: { alignSelf: 'flex-end', backgroundColor: COLORS.emerald },
  theirs: { alignSelf: 'flex-start', backgroundColor: COLORS.surface },
  inputRow: {
    flexDirection: 'row',
    padding: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    color: COLORS.text,
  },
  sendBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    justifyContent: 'center',
  },
});
