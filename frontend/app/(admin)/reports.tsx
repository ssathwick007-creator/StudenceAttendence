import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { AttendanceRecordDto, AttendanceStatus } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { FileSpreadsheet, FileText, Filter } from 'lucide-react-native';

export default function AdminReportsScreen() {
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | undefined>(undefined);

  const { data: records = [], refetch, isRefetching } = useQuery<AttendanceRecordDto[]>({
    queryKey: ['attendance_reports', statusFilter],
    queryFn: async () => {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      const res = await apiClient.get('/attendance/reports', { params });
      return res.data.data || [];
    },
  });

  const handleExportCsv = async () => {
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      const url = `${apiClient.defaults.baseURL}/attendance/reports/export/csv${query}`;
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      } else {
        Alert.alert('CSV Report', `Download available at: ${url}`);
      }
    } catch (e: any) {
      Alert.alert('Export Failed', e.message);
    }
  };

  const handleExportPdf = async () => {
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      const url = `${apiClient.defaults.baseURL}/attendance/reports/export/pdf${query}`;
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      } else {
        Alert.alert('PDF Report', `Download available at: ${url}`);
      }
    } catch (e: any) {
      Alert.alert('Export Failed', e.message);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Attendance Reports" subtitle="Historical audit trails and compliance exports" />

      <View style={{ padding: 20, flex: 1 }}>
        {/* Export Buttons */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <Button
            title="Export CSV"
            onPress={handleExportCsv}
            icon={<FileSpreadsheet size={16} color="#ffffff" />}
            size="sm"
            style={{ flex: 1 }}
          />
          <Button
            title="Export PDF"
            onPress={handleExportPdf}
            variant="secondary"
            icon={<FileText size={16} color="#0369a1" />}
            size="sm"
            style={{ flex: 1 }}
          />
        </View>

        {/* Filter Chips */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <Filter size={16} color="#0284c7" />
          <TouchableOpacity
            onPress={() => setStatusFilter(undefined)}
            style={{
              backgroundColor: statusFilter === undefined ? '#0284c7' : '#ffffff',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: statusFilter === undefined ? '#0284c7' : '#bae6fd',
            }}
          >
            <Text style={{ color: statusFilter === undefined ? '#ffffff' : '#0f172a', fontSize: 12, fontWeight: '700' }}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setStatusFilter('PRESENT')}
            style={{
              backgroundColor: statusFilter === 'PRESENT' ? '#059669' : '#ffffff',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: statusFilter === 'PRESENT' ? '#059669' : '#bae6fd',
            }}
          >
            <Text style={{ color: statusFilter === 'PRESENT' ? '#ffffff' : '#059669', fontSize: 12, fontWeight: '700' }}>Present</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setStatusFilter('LATE')}
            style={{
              backgroundColor: statusFilter === 'LATE' ? '#d97706' : '#ffffff',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: statusFilter === 'LATE' ? '#d97706' : '#bae6fd',
            }}
          >
            <Text style={{ color: statusFilter === 'LATE' ? '#ffffff' : '#d97706', fontSize: 12, fontWeight: '700' }}>Late</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setStatusFilter('ABSENT')}
            style={{
              backgroundColor: statusFilter === 'ABSENT' ? '#dc2626' : '#ffffff',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: statusFilter === 'ABSENT' ? '#dc2626' : '#bae6fd',
            }}
          >
            <Text style={{ color: statusFilter === 'ABSENT' ? '#ffffff' : '#dc2626', fontSize: 12, fontWeight: '700' }}>Absent</Text>
          </TouchableOpacity>
        </View>

        {/* Reports Records List */}
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: 10, padding: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#0f172a', fontSize: 15, fontWeight: '700' }}>
                    {item.studentName} ({item.studentNumber})
                  </Text>
                  <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '600', marginTop: 2 }}>
                    {item.subjectName} ({item.subjectCode})
                  </Text>
                  <Text style={{ color: '#64748b', fontSize: 11, marginTop: 4 }}>
                    Faculty: {item.facultyName} • {item.attendanceDate} {item.checkInTime ? item.checkInTime.substring(11, 16) : ''}
                  </Text>
                </View>
                <Badge status={item.status} size="sm" />
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <Card style={{ alignItems: 'center', marginTop: 20, padding: 24 }}>
              <Text style={{ color: '#64748b', fontWeight: '600' }}>No attendance records match filter</Text>
            </Card>
          }
        />
      </View>
    </View>
  );
}
