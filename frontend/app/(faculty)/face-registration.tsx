import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, RefreshControl, Platform, TextInput } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { useAuth } from '../../src/store/authContext';
import { StudentDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { FaceCameraModal } from '../../src/components/FaceCameraModal';
import { Camera, CheckCircle2, XCircle, Trash2, Search, Sparkles } from 'lucide-react-native';

const AVATAR_COLORS = [
  { bg: '#e0f2fe', text: '#0284c7', border: '#7dd3fc' },
  { bg: '#d1fae5', text: '#059669', border: '#6ee7b7' },
  { bg: '#ede9fe', text: '#6d28d9', border: '#c4b5fd' },
  { bg: '#fef3c7', text: '#d97706', border: '#fcd34d' },
];

export default function FacultyFaceRegistrationScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const facultyId = user?.facultyId;

  const [selectedStudent, setSelectedStudent] = useState<StudentDto | null>(null);
  const [cameraVisible, setCameraVisible] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const showNotice = (heading: string, body: string) => {
    setStatusBanner(body);
    if (Platform.OS !== 'web') {
      Alert.alert(heading, body);
    }
  };

  const { data: students = [], isLoading, refetch, isRefetching } = useQuery<StudentDto[]>({
    queryKey: ['faculty_assigned_students', facultyId],
    queryFn: async () => {
      if (!facultyId) return [];
      const res = await apiClient.get(`/faculty/${facultyId}/students`);
      return res.data.data || [];
    },
    enabled: !!facultyId,
  });

  const registerMutation = useMutation({
    mutationFn: async (imageBase64: string) => {
      if (!selectedStudent) throw new Error('No student selected');
      const res = await apiClient.post('/face/register', {
        studentId: selectedStudent.id,
        imageBase64,
      });
      return res.data;
    },
    onSuccess: () => {
      const enrolledName = selectedStudent?.fullName || 'student';
      queryClient.invalidateQueries({ queryKey: ['faculty_assigned_students'] });
      setSelectedStudent(null);
      showNotice('Registration Successful', `Biometric face profile registered for ${enrolledName}.`);
    },
    onError: () => {
      // FaceCameraModal surfaces capture/recognition errors inline without closing the scanner.
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (studentId: string) => {
      await apiClient.delete(`/face/${studentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculty_assigned_students'] });
      showNotice('Profile Deleted', 'Biometric face template removed.');
    },
  });

  const enrolledCount = students.filter((s) => s.faceRegistered).length;
  const pendingCount = Math.max(0, students.length - enrolledCount);
  const pct = students.length > 0 ? Math.round((enrolledCount / students.length) * 100) : 0;

  const filtered = students.filter(
    (s) =>
      (s.fullName || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.studentNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Biometric Face Enrollment" subtitle="Enroll and update student face embeddings" />

      <View style={{ padding: 20, flex: 1 }}>
        {/* Inline Success Banner */}
        {statusBanner && (
          <View
            style={{
              backgroundColor: '#d1fae5',
              borderWidth: 1.5,
              borderColor: '#34d399',
              borderRadius: 12,
              padding: 12,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <CheckCircle2 size={18} color="#059669" style={{ marginRight: 8 }} />
            <Text style={{ color: '#065f46', fontSize: 13, fontWeight: '700', flex: 1 }}>{statusBanner}</Text>
          </View>
        )}

        {/* Colorful Enrollment Summary Card */}
        <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', height: 4 }}>
            <View style={{ flex: 1, backgroundColor: '#0284c7' }} />
            <View style={{ flex: 1, backgroundColor: '#10b981' }} />
            <View style={{ flex: 1, backgroundColor: '#f59e0b' }} />
            <View style={{ flex: 1, backgroundColor: '#8b5cf6' }} />
          </View>
          <View style={{ padding: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Sparkles size={16} color="#0284c7" style={{ marginRight: 6 }} />
                <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '800' }}>Enrollment Progress</Text>
              </View>
              <Text style={{ color: '#0284c7', fontSize: 13, fontWeight: '800' }}>{pct}% Complete</Text>
            </View>

            <View style={{ height: 8, backgroundColor: '#e0f2fe', borderRadius: 4, overflow: 'hidden', marginBottom: 10 }}>
              <View style={{ width: `${Math.max(4, pct)}%`, height: '100%', backgroundColor: '#10b981', borderRadius: 4 }} />
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, backgroundColor: '#e0f2fe', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center' }}>
                <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '800' }}>{students.length} Total</Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#d1fae5', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center' }}>
                <Text style={{ color: '#059669', fontSize: 12, fontWeight: '800' }}>{enrolledCount} Enrolled</Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#fef3c7', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center' }}>
                <Text style={{ color: '#d97706', fontSize: 12, fontWeight: '800' }}>{pendingCount} Pending</Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Search Filter */}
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
            placeholder="Search student by name or ID..."
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, color: '#0f172a', paddingVertical: 10, fontSize: 13 }}
          />
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item, index }) => {
            const palette = AVATAR_COLORS[index % AVATAR_COLORS.length];
            const initials = (item.fullName || 'ST')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <Card style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: palette.bg,
                        borderWidth: 1.5,
                        borderColor: palette.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}
                    >
                      <Text style={{ color: palette.text, fontSize: 14, fontWeight: '800' }}>{initials}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '700' }}>
                        {item.fullName}
                      </Text>
                      <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '600', marginTop: 2 }}>
                        ID: {item.studentNumber}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                        {item.faceRegistered ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#d1fae5', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                            <CheckCircle2 size={12} color="#059669" style={{ marginRight: 4 }} />
                            <Text style={{ color: '#059669', fontSize: 11, fontWeight: '700' }}>Enrolled</Text>
                          </View>
                        ) : (
                          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff1f2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                            <XCircle size={12} color="#e11d48" style={{ marginRight: 4 }} />
                            <Text style={{ color: '#e11d48', fontSize: 11, fontWeight: '700' }}>Not Enrolled</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      title={item.faceRegistered ? 'Update' : 'Enroll'}
                      onPress={() => {
                        setSelectedStudent(item);
                        setCameraVisible(true);
                      }}
                      icon={<Camera size={14} color={item.faceRegistered ? '#0284c7' : '#ffffff'} />}
                      size="sm"
                      variant={item.faceRegistered ? 'outline' : 'primary'}
                    />

                    {item.faceRegistered && (
                      <TouchableOpacity
                        onPress={() => {
                          if (Platform.OS === 'web') {
                            if (typeof window === 'undefined' || !window.confirm || window.confirm(`Delete biometric template for ${item.fullName}?`)) {
                              deleteMutation.mutate(item.id);
                            }
                          } else {
                            Alert.alert('Delete Biometric', `Delete biometric template for ${item.fullName}?`, [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
                            ]);
                          }
                        }}
                        style={{ padding: 8, backgroundColor: '#fff1f2', borderRadius: 8, borderWidth: 1, borderColor: '#fecaca' }}
                      >
                        <Trash2 size={16} color="#e11d48" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </Card>
            );
          }}
          ListEmptyComponent={
            <Card style={{ alignItems: 'center', padding: 24 }}>
              <Text style={{ color: '#64748b', fontWeight: '600' }}>
                {isLoading ? 'Loading assigned students...' : 'No matching students found.'}
              </Text>
            </Card>
          }
        />
      </View>

      <FaceCameraModal
        visible={cameraVisible}
        onClose={() => {
          setCameraVisible(false);
          setSelectedStudent(null);
        }}
        onCapture={async (base64) => {
          await registerMutation.mutateAsync(base64);
        }}
        title={`Enroll Face: ${selectedStudent?.fullName || 'Student'}`}
        subtitle="Maintain front-facing posture with even lighting"
      />
    </View>
  );
}
