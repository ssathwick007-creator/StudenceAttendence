import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  RefreshControl,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../src/api/client';
import { useAuth } from '../../src/store/authContext';
import { StudentDto, DepartmentDto, CourseDto, CreateStudentRequest } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { FaceCameraModal } from '../../src/components/FaceCameraModal';
import { Plus, Search, Trash2, Mail, GraduationCap, CheckCircle2, XCircle, Camera, Sparkles } from 'lucide-react-native';

export default function AdminStudentsScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState<string>('');
  const [modalVisible, setModalVisible] = useState<boolean>(false);

  // Form states
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('Password123!');
  const [studentNumber, setStudentNumber] = useState<string>('');
  const [batchYear, setBatchYear] = useState<string>('2024');
  const [semester, setSemester] = useState<string>('4');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [courseId, setCourseId] = useState<string>('');

  const orgId = user?.organizationId;
  const [selectedStudentForFace, setSelectedStudentForFace] = useState<StudentDto | null>(null);

  const enrollFaceMutation = useMutation({
    mutationFn: async (imageBase64: string) => {
      if (!selectedStudentForFace) throw new Error('No student selected');
      const res = await apiClient.post('/face/register', {
        studentId: selectedStudentForFace.id,
        imageBase64,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_students'] });
      if (Platform.OS === 'web') {
        window.alert(`Biometric face registered for ${selectedStudentForFace?.fullName}.`);
      } else {
        Alert.alert('Face Enrolled', `Biometric face registered for ${selectedStudentForFace?.fullName}.`);
      }
      setSelectedStudentForFace(null);
    },
    onError: () => {
      // FaceCameraModal surfaces capture/recognition errors inline without closing the scanner.
    },
  });

  const { data: studentList = [], isLoading, refetch, isRefetching } = useQuery<StudentDto[]>({
    queryKey: ['admin_students', orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const res = await apiClient.get(`/organizations/${orgId}/students`);
      return res.data.data || [];
    },
    enabled: !!orgId,
  });

  const { data: departments = [] } = useQuery<DepartmentDto[]>({
    queryKey: ['departments', orgId],
    queryFn: async () => {
      const res = await apiClient.get('/departments');
      return res.data.data || [];
    },
  });

  const { data: courses = [] } = useQuery<CourseDto[]>({
    queryKey: ['courses', orgId],
    queryFn: async () => {
      const res = await apiClient.get('/courses');
      return res.data.data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: CreateStudentRequest) => {
      if (!orgId) throw new Error('Organization context is missing');
      const res = await apiClient.post(`/organizations/${orgId}/students`, payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_students'] });
      queryClient.invalidateQueries({ queryKey: ['admin_analytics'] });
      setModalVisible(false);
      resetForm();
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to create student');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/students/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_students'] });
      queryClient.invalidateQueries({ queryKey: ['admin_analytics'] });
    },
    onError: (err: any) => {
      if (Platform.OS === 'web') {
        window.alert(err.response?.data?.message || err.message || 'Failed to delete student');
      } else {
        Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to delete student');
      }
    },
  });

  const confirmDeleteStudent = (id: string, name: string) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm) {
        if (window.confirm(`Are you sure you want to delete ${name}?`)) {
          deleteMutation.mutate(id);
        }
      } else {
        deleteMutation.mutate(id);
      }
    } else {
      Alert.alert('Delete Student', `Are you sure you want to delete ${name}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(id) },
      ]);
    }
  };

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPassword('Password123!');
    setStudentNumber('');
    setBatchYear('2024');
    setSemester('4');
    setDepartmentId('');
    setCourseId('');
  };

  const fillSampleStudent = () => {
    const tag = Math.floor(100 + Math.random() * 900);
    setFirstName('Ananya');
    setLastName('Verma');
    setStudentNumber(`STU${tag}`);
    setEmail(`stu${tag}@abc.edu`);
    setPassword('Password123!');
    setBatchYear('2025');
    setSemester('3');
    if (departments.length > 0) setDepartmentId(departments[0].id);
    if (courses.length > 0) setCourseId(courses[0].id);
  };

  const handleCreate = () => {
    if (!firstName || !lastName || !email || !studentNumber) {
      Alert.alert('Validation', 'Please fill in required fields.');
      return;
    }
    createMutation.mutate({
      firstName,
      lastName,
      email,
      password,
      studentNumber,
      batchYear: batchYear || '2024',
      semester: semester || '1',
      departmentId: departmentId || undefined,
      courseId: courseId || undefined,
    });
  };

  const filteredStudents = studentList.filter(
    (s) =>
      (s.fullName || `${s.firstName || ''} ${s.lastName || ''}`).toLowerCase().includes(search.toLowerCase()) ||
      (s.studentNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.email || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Enrolled Students" subtitle="Manage registered student biometric profiles" />

      <View style={{ padding: 20, flex: 1 }}>
        {/* Search & Add Action Bar */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#bae6fd',
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 12,
            }}
          >
            <Search size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by student ID, name..."
              placeholderTextColor="#94a3b8"
              style={{ flex: 1, color: '#0f172a', paddingVertical: 10, fontSize: 13 }}
            />
          </View>
          <Button
            title="Add Student"
            onPress={() => setModalVisible(true)}
            icon={<Plus size={16} color="#ffffff" />}
          />
        </View>

        {/* Student List */}
        <FlatList
          data={filteredStudents}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800' }}>
                      {item.fullName || `${item.firstName || ''} ${item.lastName || ''}`.trim() || item.email || 'Student'}
                    </Text>
                    <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: '#bae6fd' }}>
                      <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>
                        {item.studentNumber}
                      </Text>
                    </View>
                  </View>

                  <Text style={{ color: '#475569', fontSize: 13 }}>
                    {item.courseName || item.departmentName || 'Computer Science'} • Sem {item.semester}
                  </Text>

                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <Mail size={13} color="#64748b" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#64748b', fontSize: 12 }}>{item.email}</Text>
                  </View>

                  {/* Biometric Status Tag */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                    {item.faceRegistered ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.12)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                        <CheckCircle2 size={12} color="#059669" style={{ marginRight: 4 }} />
                        <Text style={{ color: '#059669', fontSize: 11, fontWeight: '700' }}>Face Registered</Text>
                      </View>
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.12)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                        <XCircle size={12} color="#dc2626" style={{ marginRight: 4 }} />
                        <Text style={{ color: '#dc2626', fontSize: 11, fontWeight: '700' }}>Face Missing</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => setSelectedStudentForFace(item)}
                    style={{
                      padding: 8,
                      backgroundColor: '#e0f2fe',
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: '#bae6fd',
                    }}
                    accessibilityLabel="Enroll Face"
                  >
                    <Camera size={16} color="#0284c7" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => confirmDeleteStudent(item.id, item.fullName || item.email || 'this student')}
                    style={{
                      padding: 8,
                      backgroundColor: '#fef2f2',
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: '#fecaca',
                    }}
                    accessibilityLabel="Delete Student"
                  >
                    <Trash2 size={16} color="#dc2626" />
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <GraduationCap size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
              <Text style={{ color: '#475569', fontSize: 15, fontWeight: '600' }}>
                {isLoading ? 'Loading student roster...' : 'No students found.'}
              </Text>
            </View>
          }
        />
      </View>

      {/* Add Student Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 }}>
          <Card style={{ maxHeight: '90%', padding: 20 }}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Text style={{ color: '#0f172a', fontSize: 18, fontWeight: '800' }}>
                  Register New Student
                </Text>
                <TouchableOpacity
                  onPress={fillSampleStudent}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#e0f2fe',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#7dd3fc',
                  }}
                >
                  <Sparkles size={12} color="#0284c7" style={{ marginRight: 4 }} />
                  <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>Fill Sample</Text>
                </TouchableOpacity>
              </View>

              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>FIRST NAME *</Text>
                    <TextInput
                      value={firstName}
                      onChangeText={setFirstName}
                      placeholder="e.g. John"
                      placeholderTextColor="#94a3b8"
                      style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>LAST NAME *</Text>
                    <TextInput
                      value={lastName}
                      onChangeText={setLastName}
                      placeholder="e.g. Doe"
                      placeholderTextColor="#94a3b8"
                      style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                    />
                  </View>
                </View>

                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>STUDENT ID NUMBER *</Text>
                  <TextInput
                    value={studentNumber}
                    onChangeText={setStudentNumber}
                    placeholder="e.g. STU006"
                    placeholderTextColor="#94a3b8"
                    style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                  />
                </View>

                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>STUDENT EMAIL *</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="e.g. stu006@abc.edu"
                    placeholderTextColor="#94a3b8"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                  />
                </View>

                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>INITIAL LOGIN PASSWORD *</Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="e.g. Password123!"
                    placeholderTextColor="#94a3b8"
                    style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>BATCH YEAR</Text>
                    <TextInput
                      value={batchYear}
                      onChangeText={setBatchYear}
                      placeholder="2024"
                      keyboardType="numeric"
                      placeholderTextColor="#94a3b8"
                      style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>SEMESTER</Text>
                    <TextInput
                      value={semester}
                      onChangeText={setSemester}
                      placeholder="4"
                      keyboardType="numeric"
                      placeholderTextColor="#94a3b8"
                      style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                    />
                  </View>
                </View>

                {/* Department Selector */}
                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>DEPARTMENT</Text>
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
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <Button
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setModalVisible(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Create Student"
                    onPress={handleCreate}
                    loading={createMutation.isPending}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Face Camera Modal for Admin direct face enrollment */}
      <FaceCameraModal
        visible={!!selectedStudentForFace}
        onClose={() => setSelectedStudentForFace(null)}
        onCapture={async (base64) => {
          await enrollFaceMutation.mutateAsync(base64);
        }}
        title={`Enroll Face: ${selectedStudentForFace?.fullName || 'Student'}`}
        subtitle="Align student's face within the oval guide"
      />
    </View>
  );
}
