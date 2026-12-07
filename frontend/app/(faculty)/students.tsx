import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { useAuth } from '../../src/store/authContext';
import { StudentDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Mail, ChevronRight, Search, GraduationCap } from 'lucide-react-native';

export default function FacultyStudentsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const facultyId = user?.facultyId;
  const [search, setSearch] = useState<string>('');

  const { data: students = [], isLoading, refetch, isRefetching } = useQuery<StudentDto[]>({
    queryKey: ['faculty_assigned_students', facultyId],
    queryFn: async () => {
      if (!facultyId) return [];
      const res = await apiClient.get(`/faculty/${facultyId}/students`);
      return res.data.data || [];
    },
    enabled: !!facultyId,
  });

  const filtered = students.filter(
    (s) =>
      (s.fullName || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.studentNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.email || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Enrolled Students" subtitle="Students attending your assigned subjects" />

      <View style={{ paddingHorizontal: 20, paddingTop: 16, flex: 1 }}>
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#bae6fd',
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            marginBottom: 14,
          }}
        >
          <Search size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Filter by student name or ID..."
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, color: '#0f172a', paddingVertical: 10, fontSize: 13 }}
          />
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push(`/(faculty)/students/${item.id}`)}
              activeOpacity={0.75}
            >
              <Card style={{ marginBottom: 12, padding: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '700' }}>
                      {item.fullName}
                    </Text>
                    <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '600', marginTop: 2 }}>
                      ID: {item.studentNumber} • Sem {item.semester}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Mail size={12} color="#64748b" style={{ marginRight: 4 }} />
                      <Text style={{ color: '#64748b', fontSize: 12 }}>{item.email}</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {item.faceRegistered ? (
                      <View style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                        <Text style={{ color: '#059669', fontSize: 11, fontWeight: '700' }}>Face Active</Text>
                      </View>
                    ) : (
                      <View style={{ backgroundColor: 'rgba(239, 68, 68, 0.12)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                        <Text style={{ color: '#dc2626', fontSize: 11, fontWeight: '700' }}>No Face</Text>
                      </View>
                    )}
                    <ChevronRight size={18} color="#0284c7" />
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 50 }}>
              <GraduationCap size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
              <Text style={{ color: '#475569', fontSize: 15, fontWeight: '600' }}>
                {isLoading ? 'Loading students...' : 'No students match your filter.'}
              </Text>
            </View>
          }
        />
      </View>
    </View>
  );
}
