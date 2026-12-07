import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { useAuth } from '../../src/store/authContext';
import { StudentDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { FaceCameraModal } from '../../src/components/FaceCameraModal';
import {
  Camera,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Sun,
  ScanFace,
  UserCheck,
  Sparkles,
  Lock,
} from 'lucide-react-native';

export default function StudentFaceRegistrationScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [cameraVisible, setCameraVisible] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'info'; text: string } | null>(null);
  const studentId = user?.studentId;

  const showNotice = (heading: string, body: string) => {
    setStatusBanner({ type: 'success', text: body });
    if (Platform.OS !== 'web') {
      Alert.alert(heading, body);
    }
  };

  const { data: student } = useQuery<StudentDto | null>({
    queryKey: ['student_profile', studentId],
    queryFn: async () => {
      if (!studentId) return null;
      const res = await apiClient.get(`/students/${studentId}`);
      return res.data.data;
    },
    enabled: !!studentId,
  });

  const registerMutation = useMutation({
    mutationFn: async (imageBase64: string) => {
      const targetStudentId = student?.id || studentId;
      if (!targetStudentId) {
        throw new Error('Student profile not found for this account.');
      }

      const res = await apiClient.post('/face/register', {
        studentId: targetStudentId,
        imageBase64,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student_profile'] });
      showNotice('Success', 'Your face biometric profile has been registered and saved!');
    },
    onError: () => {
      // FaceCameraModal surfaces capture/recognition errors inline without closing the scanner.
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const targetStudentId = student?.id || studentId;
      if (!targetStudentId) return;
      await apiClient.delete(`/face/${targetStudentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student_profile'] });
      setStatusBanner({ type: 'info', text: 'Your biometric face profile has been removed.' });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Failed to delete face profile';
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.alert) {
        window.alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    },
  });

  const hasFace = student?.faceRegistered;

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Face ID Registration" subtitle="Manage your biometric recognition template" showBack />

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Inline Status Banner */}
        {statusBanner && (
          <View
            style={{
              backgroundColor: statusBanner.type === 'success' ? '#d1fae5' : '#e0f2fe',
              borderWidth: 1.5,
              borderColor: statusBanner.type === 'success' ? '#34d399' : '#38bdf8',
              borderRadius: 14,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <CheckCircle2
              size={20}
              color={statusBanner.type === 'success' ? '#059669' : '#0284c7'}
              style={{ marginRight: 10 }}
            />
            <Text
              style={{
                color: statusBanner.type === 'success' ? '#065f46' : '#0369a1',
                fontSize: 13,
                fontWeight: '700',
                flex: 1,
              }}
            >
              {statusBanner.text}
            </Text>
          </View>
        )}

        {/* Colorful Biometric Hero Status Card */}
        <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', height: 5 }}>
            <View style={{ flex: 1, backgroundColor: '#0284c7' }} />
            <View style={{ flex: 1, backgroundColor: '#06b6d4' }} />
            <View style={{ flex: 1, backgroundColor: '#10b981' }} />
            <View style={{ flex: 1, backgroundColor: '#8b5cf6' }} />
          </View>

          <View style={{ padding: 24, alignItems: 'center' }}>
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: hasFace ? '#d1fae5' : '#e0f2fe',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: 14,
                borderWidth: 3,
                borderColor: hasFace ? '#10b981' : '#38bdf8',
              }}
            >
              <View
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 36,
                  backgroundColor: '#ffffff',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                {hasFace ? (
                  <CheckCircle2 size={38} color="#059669" />
                ) : (
                  <ScanFace size={38} color="#0284c7" />
                )}
              </View>
            </View>

            <View
              style={{
                backgroundColor: hasFace ? '#d1fae5' : '#fef3c7',
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 9999,
                marginBottom: 10,
              }}
            >
              <Text style={{ color: hasFace ? '#047857' : '#b45309', fontSize: 11, fontWeight: '800' }}>
                {hasFace ? 'BIOMETRIC PROFILE ACTIVE' : 'ENROLLMENT REQUIRED'}
              </Text>
            </View>

            <Text style={{ color: '#0f172a', fontSize: 20, fontWeight: '900', textAlign: 'center' }}>
              {hasFace ? 'Face ID Ready for Check-In' : 'Register Your Face ID'}
            </Text>
            <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
              {hasFace
                ? 'Your 128-dimensional biometric template is securely stored for instant classroom verification.'
                : 'Capture a bright, front-facing portrait via camera or upload a photo to activate AI attendance.'}
            </Text>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' }}>
              <Button
                title={hasFace ? 'Update Face Scan' : 'Open Face Scanner'}
                onPress={() => setCameraVisible(true)}
                icon={<Camera size={16} color="#ffffff" />}
                variant="primary"
                size="lg"
                style={{ flex: 1 }}
              />

              {hasFace && (
                <TouchableOpacity
                  onPress={() => {
                    if (Platform.OS === 'web') {
                      if (typeof window === 'undefined' || !window.confirm || window.confirm('Are you sure you want to delete your biometric face data?')) {
                        deleteMutation.mutate();
                      }
                    } else {
                      Alert.alert(
                        'Delete Face Profile',
                        'Are you sure you want to delete your biometric face data?',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
                        ]
                      );
                    }
                  }}
                  style={{
                    backgroundColor: '#fff1f2',
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 1.5,
                    borderColor: '#fda4af',
                  }}
                  accessibilityLabel="Delete Face Profile"
                >
                  <Trash2 size={20} color="#e11d48" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Card>

        {/* Colorful 4-Step Capture Checklist */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Sparkles size={18} color="#0284c7" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '800' }}>
              Quick Capture Tips
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 140, backgroundColor: '#fef3c7', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#fde68a' }}>
              <Sun size={18} color="#d97706" style={{ marginBottom: 6 }} />
              <Text style={{ color: '#78350f', fontSize: 13, fontWeight: '800' }}>Good Lighting</Text>
              <Text style={{ color: '#92400e', fontSize: 11, marginTop: 2 }}>Face a window or room light evenly.</Text>
            </View>

            <View style={{ flex: 1, minWidth: 140, backgroundColor: '#e0f2fe', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#bae6fd' }}>
              <ScanFace size={18} color="#0284c7" style={{ marginBottom: 6 }} />
              <Text style={{ color: '#0c4a6e', fontSize: 13, fontWeight: '800' }}>Center Pose</Text>
              <Text style={{ color: '#0369a1', fontSize: 11, marginTop: 2 }}>Keep your head straight inside the oval.</Text>
            </View>

            <View style={{ flex: 1, minWidth: 140, backgroundColor: '#d1fae5', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#a7f3d0' }}>
              <UserCheck size={18} color="#059669" style={{ marginBottom: 6 }} />
              <Text style={{ color: '#064e3b', fontSize: 13, fontWeight: '800' }}>Solo Frame</Text>
              <Text style={{ color: '#065f46', fontSize: 11, marginTop: 2 }}>Ensure only one person is visible.</Text>
            </View>

            <View style={{ flex: 1, minWidth: 140, backgroundColor: '#ede9fe', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#ddd6fe' }}>
              <Lock size={18} color="#7c3aed" style={{ marginBottom: 6 }} />
              <Text style={{ color: '#4c1d95', fontSize: 13, fontWeight: '800' }}>Clear Face</Text>
              <Text style={{ color: '#5b21b6', fontSize: 11, marginTop: 2 }}>Remove masks or dark sunglasses.</Text>
            </View>
          </View>
        </Card>

        {/* Biometric Privacy & Security Note */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <ShieldCheck size={20} color="#059669" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800' }}>
              Biometric Data Privacy
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>128-d Vector Only</Text>
            </View>
            <View style={{ backgroundColor: '#d1fae5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ color: '#059669', fontSize: 11, fontWeight: '700' }}>No Raw Photos Saved</Text>
            </View>
            <View style={{ backgroundColor: '#ede9fe', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ color: '#6d28d9', fontSize: 11, fontWeight: '700' }}>Tenant Isolated</Text>
            </View>
          </View>

          <Text style={{ color: '#64748b', fontSize: 12, lineHeight: 18 }}>
            Only normalized mathematical descriptors are persisted in SQLite. You can update or delete your biometric template anytime.
          </Text>
        </Card>
      </ScrollView>

      {/* Colorful Face Camera Modal */}
      <FaceCameraModal
        visible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onCapture={async (base64) => {
          await registerMutation.mutateAsync(base64);
        }}
        title="Student Face Registration"
        subtitle="Align your face inside the oval frame"
      />
    </View>
  );
}
