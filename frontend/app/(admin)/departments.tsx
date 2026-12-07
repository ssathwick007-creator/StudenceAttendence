import React, { useState } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { DepartmentDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Building2, Plus, Trash2, Sparkles } from 'lucide-react-native';

const SAMPLE_DEPARTMENTS = [
  { name: 'AI & Data Science', code: 'AIDS' },
  { name: 'Mechanical Engineering', code: 'ME' },
  { name: 'Electronics & Comm', code: 'ECE' },
];

export default function AdminDepartmentsScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState<string>('');
  const [code, setCode] = useState<string>('');

  const { data: departments = [], isLoading, refetch, isRefetching } = useQuery<DepartmentDto[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await apiClient.get('/departments');
      return res.data.data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: { name: string; code: string }) => {
      const res = await apiClient.post('/departments', payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['admin_analytics'] });
      setName('');
      setCode('');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to create department');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/departments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['admin_analytics'] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to delete department');
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Departments" subtitle="Academic faculties and university divisions" showBack />

      <View style={{ padding: 20, flex: 1 }}>
        {/* Create Department Form */}
        <Card style={{ marginBottom: 16 }}>
          <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '800', marginBottom: 10 }}>
            Add Department
          </Text>

          {/* Sample Presets */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12, alignItems: 'center' }}>
            <Sparkles size={13} color="#0284c7" />
            <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>Samples:</Text>
            {SAMPLE_DEPARTMENTS.map((sample) => (
              <TouchableOpacity
                key={sample.code}
                onPress={() => {
                  setName(sample.name);
                  setCode(sample.code);
                }}
                style={{
                  backgroundColor: '#e0f2fe',
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: '#bae6fd',
                }}
              >
                <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>
                  {sample.name} ({sample.code})
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name (e.g. Mechanical Eng)"
              placeholderTextColor="#94a3b8"
              style={{ flex: 2, backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd', fontSize: 13 }}
            />
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="Code (ME)"
              placeholderTextColor="#94a3b8"
              style={{ flex: 1, backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd', fontSize: 13 }}
            />
          </View>
          <Button
            title="Create Department"
            onPress={() => {
              if (name.trim() && code.trim()) createMutation.mutate({ name: name.trim(), code: code.trim() });
              else Alert.alert('Validation', 'Please provide both department name and code.');
            }}
            loading={createMutation.isPending}
            size="sm"
            icon={<Plus size={14} color="#ffffff" />}
          />
        </Card>

        {/* List */}
        <FlatList
          data={departments}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: 10, padding: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#e0f2fe', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                    <Building2 size={18} color="#0284c7" />
                  </View>
                  <View>
                    <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '700' }}>{item.name}</Text>
                    <Text style={{ color: '#64748b', fontSize: 12 }}>Code: {item.code}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => deleteMutation.mutate(item.id)}
                  style={{ padding: 8, backgroundColor: '#fef2f2', borderRadius: 8, borderWidth: 1, borderColor: '#fecaca' }}
                >
                  <Trash2 size={16} color="#dc2626" />
                </TouchableOpacity>
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <Card style={{ alignItems: 'center', padding: 24 }}>
              <Text style={{ color: '#64748b', fontSize: 14 }}>
                {isLoading ? 'Loading departments...' : 'No departments yet. Tap a sample above or add your own.'}
              </Text>
            </Card>
          }
        />
      </View>
    </View>
  );
}
