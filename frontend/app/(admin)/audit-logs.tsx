import React from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { AuditLogDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { History, Globe, Clock } from 'lucide-react-native';

export default function AdminAuditLogsScreen() {
  const { data: logs = [], isLoading, refetch, isRefetching } = useQuery<AuditLogDto[]>({
    queryKey: ['audit_logs'],
    queryFn: async () => {
      const res = await apiClient.get('/audit-logs');
      return res.data.data || [];
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Security Audit Logs" subtitle="Tamper-evident trail of administrative and biometric events" showBack />

      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
        renderItem={({ item }) => {
          const isBiometric = (item.action || '').includes('VERIFICATION') || (item.action || '').includes('REGISTRATION');
          return (
            <Card style={{ marginBottom: 12, padding: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View
                    style={{
                      backgroundColor: isBiometric ? 'rgba(16, 185, 129, 0.12)' : '#e0f2fe',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: isBiometric ? '#6ee7b7' : '#bae6fd',
                      marginRight: 8,
                    }}
                  >
                    <Text
                      style={{
                        color: isBiometric ? '#059669' : '#0284c7',
                        fontSize: 11,
                        fontWeight: '800',
                      }}
                    >
                      {item.action}
                    </Text>
                  </View>
                  <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>{item.entity}</Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Clock size={12} color="#64748b" style={{ marginRight: 4 }} />
                  <Text style={{ color: '#64748b', fontSize: 11 }}>
                    {item.timestamp ? item.timestamp.substring(0, 19).replace('T', ' ') : ''}
                  </Text>
                </View>
              </View>

              {item.metadata && (
                <Text style={{ color: '#0f172a', fontSize: 13, marginBottom: 6, fontWeight: '500' }}>
                  {item.metadata}
                </Text>
              )}

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: '#64748b', fontSize: 11 }}>
                  By: {item.userName || item.userEmail || 'System'}
                </Text>
                {item.ipAddress && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Globe size={11} color="#0ea5e9" style={{ marginRight: 3 }} />
                    <Text style={{ color: '#64748b', fontSize: 11 }}>{item.ipAddress}</Text>
                  </View>
                )}
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <History size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
            <Text style={{ color: '#475569', fontSize: 15, fontWeight: '600' }}>
              {isLoading ? 'Loading audit records...' : 'No audit events recorded yet.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}
