import React, { useState } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { SubjectDto, DepartmentDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { FileSpreadsheet, Plus, Trash2, Sparkles } from 'lucide-react-native';

const SAMPLE_SUBJECTS = [
  { name: 'Computer Vision', code: 'CS405', credits: '4' },
  { name: 'Cloud Computing', code: 'CS402', credits: '3' },
];

export default function AdminSubjectsScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [credits, setCredits] = useState<string>('3');
  const [departmentId, setDepartmentId] = useState<string>('');

  const { data: subjects = [], isLoading, refetch, isRefetching } = useQuery<SubjectDto[]>({
    queryKey: ['subjects'],
    queryFn: async () => {
      const res = await apiClient.get('/subjects');
      return res.data.data || [];
    },
  });

  const { data: departments = [] } = useQuery<DepartmentDto[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await apiClient.get('/departments');
      return res.data.data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: { name: string; code: string; credits: number; departmentId: string }) => {
      const res = await apiClient.post('/subjects', {
        ...payload,
        departmentId: payload.departmentId || undefined,
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setName('');
      setCode('');
      setCredits('3');
      setDepartmentId('');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to create subject');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/subjects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to delete subject');
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Subjects & Modules" subtitle="Manage course subjects and curriculum credits" showBack />

      <View style={{ padding: 20, flex: 1 }}>
        <Card style={{ marginBottom: 16 }}>
          <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '800', marginBottom: 10 }}>
            Add Subject
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12, alignItems: 'center' }}>
            <Sparkles size={13} color="#0284c7" />
            <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>Samples:</Text>
            {SAMPLE_SUBJECTS.map((sample) => (
              <TouchableOpacity
                key={sample.code}
                onPress={() => {
                  setName(sample.name);
                  setCode(sample.code);
                  setCredits(sample.credits);
                  if (!departmentId && departments.length > 0) {
                    setDepartmentId(departments[0].id);
                  }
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

          <View style={{ gap: 10 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Subject Name (e.g. Cloud Computing)"
              placeholderTextColor="#94a3b8"
              style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd', fontSize: 13 }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="Code (CS401)"
                placeholderTextColor="#94a3b8"
                style={{ flex: 2, backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd', fontSize: 13 }}
              />
              <TextInput
                value={credits}
                onChangeText={setCredits}
                placeholder="Credits"
                keyboardType="numeric"
                placeholderTextColor="#94a3b8"
                style={{ flex: 1, backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd', fontSize: 13 }}
              />
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {departments.map((d) => {
                const selected = departmentId === d.id;
                return (
                  <TouchableOpacity
                    key={d.id}
                    onPress={() => setDepartmentId(d.id)}
                    style={{
                      backgroundColor: selected ? '#0284c7' : '#f8fafc',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: selected ? '#0284c7' : '#bae6fd',
                    }}
                  >
                    <Text style={{ color: selected ? '#ffffff' : '#0f172a', fontSize: 11, fontWeight: '600' }}>{d.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title="Create Subject"
              onPress={() => {
                if (name.trim() && code.trim()) createMutation.mutate({ name: name.trim(), code: code.trim(), credits: parseInt(credits, 10) || 3, departmentId });
                else Alert.alert('Validation', 'Please provide subject name and code.');
              }}
              loading={createMutation.isPending}
              size="sm"
              icon={<Plus size={14} color="#ffffff" />}
            />
          </View>
        </Card>

        <FlatList
          data={subjects}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: 10, padding: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#e0f2fe', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                    <FileSpreadsheet size={18} color="#0284c7" />
                  </View>
                  <View>
                    <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '700' }}>{item.name}</Text>
                    <Text style={{ color: '#64748b', fontSize: 12 }}>{item.code} • {item.credits} Credits</Text>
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
                {isLoading ? 'Loading subjects...' : 'No subjects created yet.'}
              </Text>
            </Card>
          }
        />
      </View>
    </View>
  );
}
