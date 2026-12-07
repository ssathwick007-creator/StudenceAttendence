import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, Switch, Alert, TouchableOpacity } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { AttendanceSettingsDto, UpdateAttendanceSettingsRequest } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Shield, Clock, Save, Sparkles } from 'lucide-react-native';

const POLICY_PRESETS = [
  { label: 'Standard (10m • 0.75)', threshold: '10', confidence: '0.75', duration: '60' },
  { label: 'Strict (5m • 0.85)', threshold: '5', confidence: '0.85', duration: '50' },
  { label: 'Flexible (15m • 0.65)', threshold: '15', confidence: '0.65', duration: '90' },
];

export default function AdminSettingsScreen() {
  const queryClient = useQueryClient();

  const [thresholdMinutes, setThresholdMinutes] = useState<string>('10');
  const [lateEnabled, setLateEnabled] = useState<boolean>(true);
  const [minConfidence, setMinConfidence] = useState<string>('0.75');
  const [sessionDuration, setSessionDuration] = useState<string>('60');

  const { data: settings } = useQuery<AttendanceSettingsDto>({
    queryKey: ['attendance_settings'],
    queryFn: async () => {
      const res = await apiClient.get('/attendance/settings');
      return res.data.data;
    },
  });

  useEffect(() => {
    if (settings) {
      setThresholdMinutes(String(settings.thresholdMinutes ?? 10));
      setLateEnabled(settings.lateEnabled ?? true);
      setMinConfidence(String(settings.minimumRecognitionConfidence ?? 0.75));
      setSessionDuration(String(settings.sessionDurationMinutes ?? 60));
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async (payload: UpdateAttendanceSettingsRequest) => {
      const res = await apiClient.put('/attendance/settings', payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance_settings'] });
      Alert.alert('Saved', 'Attendance policies updated successfully.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to update settings');
    },
  });

  const handleSave = () => {
    updateMutation.mutate({
      thresholdMinutes: parseInt(thresholdMinutes, 10) || 10,
      lateEnabled,
      lateStatus: 'LATE',
      minimumRecognitionConfidence: parseFloat(minConfidence) || 0.75,
      sessionDurationMinutes: parseInt(sessionDuration, 10) || 60,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Attendance Policies" subtitle="Configure organization biometric rules and thresholds" />

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Quick Policy Presets */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Sparkles size={16} color="#0284c7" style={{ marginRight: 6 }} />
            <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '800' }}>
              Sample Policy Presets
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {POLICY_PRESETS.map((preset) => (
              <TouchableOpacity
                key={preset.label}
                onPress={() => {
                  setThresholdMinutes(preset.threshold);
                  setMinConfidence(preset.confidence);
                  setSessionDuration(preset.duration);
                }}
                style={{
                  backgroundColor: '#e0f2fe',
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: '#bae6fd',
                }}
              >
                <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>{preset.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Clock size={20} color="#0284c7" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800' }}>
              Timing & Grace Periods
            </Text>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
              LATE THRESHOLD (MINUTES)
            </Text>
            <TextInput
              value={thresholdMinutes}
              onChangeText={setThresholdMinutes}
              keyboardType="numeric"
              style={{
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#bae6fd',
              }}
            />
            <Text style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>
              Students recognized after this threshold will be marked LATE instead of PRESENT.
            </Text>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
              DEFAULT SESSION DURATION (MINUTES)
            </Text>
            <TextInput
              value={sessionDuration}
              onChangeText={setSessionDuration}
              keyboardType="numeric"
              style={{
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#bae6fd',
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '700' }}>Enable Late Status</Text>
              <Text style={{ color: '#64748b', fontSize: 11, marginTop: 2 }}>
                When disabled, all check-ins before session end are marked PRESENT.
              </Text>
            </View>
            <Switch
              value={lateEnabled}
              onValueChange={setLateEnabled}
              trackColor={{ false: '#cbd5e1', true: '#38bdf8' }}
              thumbColor={lateEnabled ? '#0284c7' : '#f8fafc'}
            />
          </View>
        </Card>

        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Shield size={20} color="#059669" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800' }}>
              Biometric Accuracy & Security
            </Text>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
              MINIMUM FACE MATCH CONFIDENCE THRESHOLD (0.50 - 0.95)
            </Text>
            <TextInput
              value={minConfidence}
              onChangeText={setMinConfidence}
              keyboardType="numeric"
              style={{
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#bae6fd',
              }}
            />
            <Text style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>
              Higher values (e.g. 0.80) require stricter similarity; lower values allow wider variances.
            </Text>
          </View>
        </Card>

        <Button
          title="Save Configuration"
          onPress={handleSave}
          loading={updateMutation.isPending}
          icon={<Save size={16} color="#ffffff" />}
          size="lg"
        />
      </ScrollView>
    </View>
  );
}
