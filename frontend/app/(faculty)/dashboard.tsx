import React from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { useAuth } from '../../src/store/authContext';
import { FacultyAnalyticsDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { StatCard } from '../../src/components/StatCard';
import { Button } from '../../src/components/Button';
import {
  Users,
  CalendarCheck,
  CheckCircle2,
  TrendingUp,
  Play,
  FileSpreadsheet,
  User,
  Camera,
} from 'lucide-react-native';

export default function FacultyDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const facultyId = user?.facultyId;

  const { data, isLoading, refetch, isRefetching } = useQuery<FacultyAnalyticsDto>({
    queryKey: ['faculty_analytics', facultyId],
    queryFn: async () => {
      if (!facultyId) {
        throw new Error('Faculty ID is missing');
      }
      const res = await apiClient.get(`/analytics/faculty/${facultyId}`);
      return res.data.data;
    },
    enabled: !!facultyId,
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header
        title={`Welcome, ${user?.firstName || 'Professor'}`}
        subtitle="Faculty attendance management console"
      />

      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
      >
        {/* Metric Cards Row 1 */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <StatCard
            title="Assigned Students"
            value={isLoading ? '...' : (data?.assignedStudents ?? 0)}
            icon={<Users size={18} color="#0284c7" />}
            accentColor="#0284c7"
          />
          <StatCard
            title="Today's Classes"
            value={isLoading ? '...' : (data?.todayClasses ?? 0)}
            icon={<CalendarCheck size={18} color="#0ea5e9" />}
            accentColor="#0ea5e9"
          />
        </View>

        {/* Metric Cards Row 2 */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <StatCard
            title="Present Today"
            value={isLoading ? '...' : (data?.presentCount ?? 0)}
            icon={<CheckCircle2 size={18} color="#059669" />}
            accentColor="#059669"
          />
          <StatCard
            title="Average Attendance"
            value={isLoading ? '...' : `${data?.averageAttendance ?? 0}%`}
            icon={<TrendingUp size={18} color="#38bdf8" />}
            accentColor="#38bdf8"
          />
        </View>

        {/* Shortcuts */}
        <Card>
          <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800', marginBottom: 14 }}>
            Faculty Shortcuts
          </Text>

          <View style={{ gap: 10 }}>
            <Button
              title="Start Live Attendance Session"
              onPress={() => router.push('/(faculty)/attendance')}
              icon={<Play size={16} color="#ffffff" />}
              variant="primary"
              size="lg"
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                title="Face Registration"
                onPress={() => router.push('/(faculty)/face-registration')}
                icon={<Camera size={14} color="#0284c7" />}
                variant="outline"
                size="md"
                style={{ flex: 1 }}
              />

              <Button
                title="View Students"
                onPress={() => router.push('/(faculty)/students')}
                icon={<Users size={14} color="#0369a1" />}
                variant="secondary"
                size="md"
                style={{ flex: 1 }}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                title="Attendance Reports"
                onPress={() => router.push('/(faculty)/reports')}
                icon={<FileSpreadsheet size={14} color="#0369a1" />}
                variant="secondary"
                size="md"
                style={{ flex: 1 }}
              />

              <Button
                title="My Profile"
                onPress={() => router.push('/(faculty)/profile')}
                icon={<User size={14} color="#0369a1" />}
                variant="secondary"
                size="md"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </Card>

        {/* Assigned Subject Breakdowns */}
        {data?.subjectBreakdowns && data.subjectBreakdowns.length > 0 && (
          <Card>
            <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800', marginBottom: 12 }}>
              Teaching Modules
            </Text>
            {data.subjectBreakdowns.map((sb, idx) => (
              <View
                key={idx}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 10,
                  borderBottomWidth: idx < data.subjectBreakdowns.length - 1 ? 1 : 0,
                  borderBottomColor: '#e0f2fe',
                }}
              >
                <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '600' }}>
                  {sb.subjectName}
                </Text>
                <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#bae6fd' }}>
                  <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '700' }}>
                    {sb.enrolledCount} Students Enrolled
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
