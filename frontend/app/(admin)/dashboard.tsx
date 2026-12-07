import React from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../src/store/authContext';
import { apiClient } from '../../src/api/client';
import { OrganizationAnalyticsDto } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { StatCard } from '../../src/components/StatCard';
import {
  Users,
  GraduationCap,
  Building2,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  FileSpreadsheet,
  History,
  TrendingUp,
} from 'lucide-react-native';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const orgId = user?.organizationId;

  const { data, isLoading, refetch, isRefetching } = useQuery<OrganizationAnalyticsDto>({
    queryKey: ['admin_analytics', orgId],
    queryFn: async () => {
      const res = await apiClient.get('/analytics/organization');
      return res.data.data;
    },
  });

  const maxDeptStudents = Math.max(
    1,
    ...(data?.departmentStats?.map((d: any) => d.students || 0) || [1])
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Institution Overview" subtitle="Real-time biometric attendance metrics" />

      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
      >
        {/* Metric Cards Row 1 */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <StatCard
            title="Total Faculty"
            value={isLoading ? '...' : (data?.totalFaculty ?? 0)}
            icon={<Users size={18} color="#0284c7" />}
            accentColor="#0284c7"
          />
          <StatCard
            title="Total Students"
            value={isLoading ? '...' : (data?.totalStudents ?? 0)}
            icon={<GraduationCap size={18} color="#0ea5e9" />}
            accentColor="#0ea5e9"
          />
        </View>

        {/* Metric Cards Row 2 */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <StatCard
            title="Departments"
            value={isLoading ? '...' : (data?.totalDepartments ?? 0)}
            icon={<Building2 size={18} color="#38bdf8" />}
            accentColor="#38bdf8"
          />
          <StatCard
            title="Today's Sessions"
            value={isLoading ? '...' : (data?.todaySessions ?? 0)}
            icon={<CalendarCheck size={18} color="#0369a1" />}
            accentColor="#0369a1"
          />
        </View>

        {/* Today's Attendance Real-time Tally */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800' }}>Today's Attendance</Text>
            <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999, borderWidth: 1, borderColor: '#bae6fd' }}>
              <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '800' }}>Live Updates</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(16, 185, 129, 0.12)', justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
                <CheckCircle2 size={22} color="#059669" />
              </View>
              <Text style={{ color: '#059669', fontSize: 18, fontWeight: '800' }}>{data?.presentToday ?? 0}</Text>
              <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>Present</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(245, 158, 11, 0.14)', justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
                <Clock size={22} color="#d97706" />
              </View>
              <Text style={{ color: '#d97706', fontSize: 18, fontWeight: '800' }}>{data?.lateToday ?? 0}</Text>
              <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>Late</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(239, 68, 68, 0.12)', justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
                <XCircle size={22} color="#dc2626" />
              </View>
              <Text style={{ color: '#dc2626', fontSize: 18, fontWeight: '800' }}>{data?.absentToday ?? 0}</Text>
              <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>Absent</Text>
            </View>

            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#e0f2fe', justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
                <TrendingUp size={22} color="#0284c7" />
              </View>
              <Text style={{ color: '#0284c7', fontSize: 18, fontWeight: '800' }}>
                {data?.averageAttendancePercentage ?? 0}%
              </Text>
              <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '600' }}>Average</Text>
            </View>
          </View>
        </Card>

        {/* Weekly Trend Bar Representation */}
        <Card>
          <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800', marginBottom: 14 }}>
            Weekly Attendance Trends (Last 7 Days)
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 126, paddingTop: 10 }}>
            {data?.weeklyTrends && data.weeklyTrends.length > 0 ? (
              data.weeklyTrends.map((item, idx) => {
                const total = item.present + item.absent;
                const heightPct = total > 0 ? Math.min(100, Math.max(18, (item.present / Math.max(1, total)) * 100)) : 14;
                const barHeight = Math.round((heightPct / 100) * 84);
                return (
                  <View key={idx} style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ color: '#0284c7', fontSize: 10, fontWeight: '700', marginBottom: 4 }}>
                      {item.present}
                    </Text>
                    <View
                      style={{
                        width: 20,
                        height: barHeight,
                        backgroundColor: item.present > 0 ? '#0ea5e9' : '#bae6fd',
                        borderRadius: 6,
                      }}
                    />
                    <Text style={{ color: '#64748b', fontSize: 11, marginTop: 6, fontWeight: '600' }}>
                      {item.day}
                    </Text>
                  </View>
                );
              })
            ) : (
              <Text style={{ color: '#64748b', textAlign: 'center', width: '100%' }}>No trend history yet</Text>
            )}
          </View>
        </Card>

        {/* Department Enrollment Breakdown */}
        {data?.departmentStats && data.departmentStats.length > 0 && (
          <Card>
            <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800', marginBottom: 12 }}>
              Students by Department
            </Text>
            <View style={{ gap: 10 }}>
              {data.departmentStats.map((dept: any, idx: number) => {
                const pct = Math.round(((dept.students || 0) / maxDeptStudents) * 100);
                return (
                  <View key={idx}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ color: '#0f172a', fontSize: 13, fontWeight: '600' }}>{dept.name}</Text>
                      <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '700' }}>
                        {dept.students} {dept.students === 1 ? 'Student' : 'Students'}
                      </Text>
                    </View>
                    <View style={{ height: 8, backgroundColor: '#e0f2fe', borderRadius: 4, overflow: 'hidden' }}>
                      <View style={{ width: `${Math.max(6, pct)}%`, height: '100%', backgroundColor: '#0ea5e9', borderRadius: 4 }} />
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>
        )}

        {/* Quick Management Shortcuts */}
        <Text style={{ color: '#475569', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12, marginTop: 4 }}>
          Administrative Actions
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 30 }}>
          <TouchableOpacity
            onPress={() => router.push('/(admin)/organization')}
            style={{
              backgroundColor: '#ffffff',
              paddingVertical: 14,
              paddingHorizontal: 16,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#bae6fd',
              flexDirection: 'row',
              alignItems: 'center',
              flex: 1,
              minWidth: 150,
            }}
          >
            <Building2 size={18} color="#0284c7" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontWeight: '700', fontSize: 13 }}>Organization Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(admin)/departments')}
            style={{
              backgroundColor: '#ffffff',
              paddingVertical: 14,
              paddingHorizontal: 16,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#bae6fd',
              flexDirection: 'row',
              alignItems: 'center',
              flex: 1,
              minWidth: 150,
            }}
          >
            <BookOpen size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontWeight: '700', fontSize: 13 }}>Departments & Courses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(admin)/subjects')}
            style={{
              backgroundColor: '#ffffff',
              paddingVertical: 14,
              paddingHorizontal: 16,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#bae6fd',
              flexDirection: 'row',
              alignItems: 'center',
              flex: 1,
              minWidth: 150,
            }}
          >
            <FileSpreadsheet size={18} color="#0369a1" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontWeight: '700', fontSize: 13 }}>Academic Subjects</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(admin)/audit-logs')}
            style={{
              backgroundColor: '#ffffff',
              paddingVertical: 14,
              paddingHorizontal: 16,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#bae6fd',
              flexDirection: 'row',
              alignItems: 'center',
              flex: 1,
              minWidth: 150,
            }}
          >
            <History size={18} color="#d97706" style={{ marginRight: 8 }} />
            <Text style={{ color: '#0f172a', fontWeight: '700', fontSize: 13 }}>Security Audit Logs</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
