import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../src/api/client';
import { LiveAttendanceResponseDto, FaceVerificationResultDto } from '../../../src/types';
import { Header } from '../../../src/components/Header';
import { Card } from '../../../src/components/Card';
import { Badge } from '../../../src/components/Badge';
import { Button } from '../../../src/components/Button';
import { FaceCameraModal } from '../../../src/components/FaceCameraModal';
import {
  Camera,
  Square,
  CheckCircle2,
} from 'lucide-react-native';

export default function LiveAttendanceScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const queryClient = useQueryClient();
  const [cameraVisible, setCameraVisible] = useState<boolean>(false);
  const [verificationFeedback, setVerificationFeedback] = useState<FaceVerificationResultDto | null>(null);

  const { data: liveData } = useQuery<LiveAttendanceResponseDto>({
    queryKey: ['live_attendance', sessionId],
    queryFn: async () => {
      if (!sessionId) throw new Error('Session ID required');
      const res = await apiClient.get(`/attendance/sessions/${sessionId}/live`);
      return res.data.data;
    },
    refetchInterval: (query: any) => {
      const session = query.state.data;
      if (session && session.status !== 'ACTIVE') {
        return false;
      }
      return 1000;
    },
    refetchIntervalInBackground: false,
    enabled: !!sessionId,
  });

  const stopMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/attendance/sessions/${sessionId}/stop`);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['live_attendance', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['faculty_attendance_sessions'] });
      Alert.alert('Session Concluded', 'Attendance session completed.');
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (imageBase64: string) => {
      const res = await apiClient.post('/face/verify', { sessionId, imageBase64 });
      return res.data.data;
    },
    onSuccess: (result: FaceVerificationResultDto) => {
      setVerificationFeedback(result);
      queryClient.invalidateQueries({ queryKey: ['live_attendance', sessionId] });
      setTimeout(() => setVerificationFeedback(null), 4000);
    },
    onError: () => {
      // FaceCameraModal surfaces verification errors inline so the scanner can retry immediately.
    },
  });

  const isActive = liveData?.status === 'ACTIVE';

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header
        title={liveData?.subjectName || 'Live Attendance'}
        subtitle={liveData ? `${liveData.subjectCode} • ${liveData.facultyName}` : 'Live Class'}
        showBack
      />

      <View style={{ padding: 20, flex: 1 }}>
        {/* Verification Success Toast */}
        {verificationFeedback && (
          <View
            style={{
              backgroundColor: '#059669',
              padding: 12,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <CheckCircle2 size={20} color="#ffffff" style={{ marginRight: 8 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 13 }}>
                Verified: {verificationFeedback.studentName} ({verificationFeedback.studentNumber})
              </Text>
              <Text style={{ color: '#ffffff', fontSize: 11, opacity: 0.92 }}>
                Status: {verificationFeedback.status} • Confidence: {(verificationFeedback.confidence! * 100).toFixed(1)}%
              </Text>
            </View>
          </View>
        )}

        {/* Live Statistics Banner */}
        <Card style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: isActive ? '#059669' : '#64748b',
                  marginRight: 6,
                }}
              />
              <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '800' }}>
                {isActive ? 'LIVE 1s POLLING ACTIVE' : 'SESSION FINISHED'}
              </Text>
            </View>
            <Badge status={liveData?.status || 'SCHEDULED'} />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ color: '#64748b', fontSize: 12 }}>
              Threshold: {liveData?.thresholdTime ? liveData.thresholdTime.substring(11, 16) : '--:--'}
            </Text>
            <Text style={{ color: '#64748b', fontSize: 12 }}>
              Class Ends: {liveData?.endTime ? liveData.endTime.substring(11, 16) : '--:--'}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-around',
              alignItems: 'center',
              backgroundColor: '#f0f9ff',
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#bae6fd',
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>TOTAL</Text>
              <Text style={{ color: '#0f172a', fontSize: 18, fontWeight: '800' }}>{liveData?.totalStudents ?? 0}</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#059669', fontSize: 11, fontWeight: '700' }}>PRESENT</Text>
              <Text style={{ color: '#059669', fontSize: 18, fontWeight: '800' }}>{liveData?.presentCount ?? 0}</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#d97706', fontSize: 11, fontWeight: '700' }}>LATE</Text>
              <Text style={{ color: '#d97706', fontSize: 18, fontWeight: '800' }}>{liveData?.lateCount ?? 0}</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#dc2626', fontSize: 11, fontWeight: '700' }}>ABSENT</Text>
              <Text style={{ color: '#dc2626', fontSize: 18, fontWeight: '800' }}>{liveData?.absentCount ?? 0}</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>RATE</Text>
              <Text style={{ color: '#0284c7', fontSize: 18, fontWeight: '800' }}>{liveData?.attendancePercentage ?? 0}%</Text>
            </View>
          </View>

          {/* Action triggers */}
          {isActive && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button
                title="Scan Student Face"
                onPress={() => setCameraVisible(true)}
                icon={<Camera size={16} color="#ffffff" />}
                variant="primary"
                size="md"
                style={{ flex: 2 }}
              />
              <Button
                title="End Class"
                onPress={() => {
                  if (Platform.OS === 'web') {
                    if (typeof window === 'undefined' || !window.confirm || window.confirm('Conclude session and mark absentees?')) {
                      stopMutation.mutate();
                    }
                  } else {
                    Alert.alert('End Attendance', 'Conclude session and mark absentees?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Conclude', style: 'destructive', onPress: () => stopMutation.mutate() },
                    ]);
                  }
                }}
                loading={stopMutation.isPending}
                icon={<Square size={14} color="#ffffff" />}
                variant="danger"
                size="md"
                style={{ flex: 1 }}
              />
            </View>
          )}
        </Card>

        {/* Student Live List Header */}
        <Text style={{ color: '#475569', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 10 }}>
          Enrolled Student Live Roster ({liveData?.students?.length ?? 0})
        </Text>

        <FlatList
          data={liveData?.students || []}
          keyExtractor={(item: any) => item.studentId}
          renderItem={({ item }: { item: any }) => (
            <Card style={{ marginBottom: 10, padding: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '700' }}>
                    {item.studentName}
                  </Text>
                  <Text style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>
                    ID: {item.studentNumber}
                  </Text>

                  {item.recognitionTime && (
                    <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '600', marginTop: 4 }}>
                      Verified: {item.recognitionTime.substring(11, 19)}
                      {item.confidence ? ` • Confidence: ${(item.confidence * 100).toFixed(1)}%` : ''}
                    </Text>
                  )}
                </View>

                <Badge status={item.status} size="sm" />
              </View>
            </Card>
          )}
        />
      </View>

      {/* Real Face Camera Verification Modal */}
      <FaceCameraModal
        visible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onCapture={async (base64: string) => {
          await verifyMutation.mutateAsync(base64);
        }}
        title="Verify Student Face"
        subtitle="Align face to mark real-time attendance"
      />
    </View>
  );
}
