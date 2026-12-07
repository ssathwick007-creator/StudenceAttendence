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
import { FacultyDto, DepartmentDto, CreateFacultyRequest } from '../../src/types';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Plus, Search, Trash2, Mail, User, Building2, Sparkles } from 'lucide-react-native';

export default function AdminFacultyScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState<string>('');
  const [modalVisible, setModalVisible] = useState<boolean>(false);

  // Form states
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('Password123!');
  const [phone, setPhone] = useState<string>('');
  const [facultyNumber, setFacultyNumber] = useState<string>('');
  const [designation, setDesignation] = useState<string>('Assistant Professor');
  const [departmentId, setDepartmentId] = useState<string>('');

  const orgId = user?.organizationId;

  const { data: facultyList = [], isLoading, refetch, isRefetching } = useQuery<FacultyDto[]>({
    queryKey: ['admin_faculty', orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const res = await apiClient.get(`/organizations/${orgId}/faculty`);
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

  const createMutation = useMutation({
    mutationFn: async (payload: CreateFacultyRequest) => {
      if (!orgId) throw new Error('Organization context is missing');
      const res = await apiClient.post(`/organizations/${orgId}/faculty`, payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_faculty'] });
      queryClient.invalidateQueries({ queryKey: ['admin_analytics'] });
      setModalVisible(false);
      resetForm();
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to create faculty');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/faculty/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_faculty'] });
      queryClient.invalidateQueries({ queryKey: ['admin_analytics'] });
    },
    onError: (err: any) => {
      if (Platform.OS === 'web') {
        window.alert(err.response?.data?.message || err.message || 'Failed to delete faculty');
      } else {
        Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to delete faculty');
      }
    },
  });

  const confirmDeleteFaculty = (id: string, name: string) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm) {
        if (window.confirm(`Are you sure you want to delete ${name}?`)) {
          deleteMutation.mutate(id);
        }
      } else {
        deleteMutation.mutate(id);
      }
    } else {
      Alert.alert('Delete Faculty', `Delete ${name}?`, [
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
    setPhone('');
    setFacultyNumber('');
    setDesignation('Assistant Professor');
    setDepartmentId('');
  };

  const fillSampleFaculty = () => {
    const tag = Math.floor(100 + Math.random() * 900);
    setFirstName('Priya');
    setLastName('Nair');
    setFacultyNumber(`FAC${tag}`);
    setEmail(`priya.nair${tag}@abc.edu`);
    setPassword('Password123!');
    setDesignation('Associate Professor');
    if (departments.length > 0) {
      setDepartmentId(departments[0].id);
    }
  };

  const handleCreate = () => {
    if (!firstName || !lastName || !email || !facultyNumber) {
      Alert.alert('Validation', 'Please fill in all required fields.');
      return;
    }
    createMutation.mutate({
      firstName,
      lastName,
      email,
      password,
      phone,
      facultyNumber,
      designation,
      departmentId: departmentId || undefined,
    });
  };

  const filteredFaculty = facultyList.filter(
    (f) =>
      (f.fullName || `${f.firstName || ''} ${f.lastName || ''}`).toLowerCase().includes(search.toLowerCase()) ||
      (f.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (f.facultyNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Faculty Members" subtitle="Manage academic staff and teaching faculties" />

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
              placeholder="Search by name, ID or email..."
              placeholderTextColor="#94a3b8"
              style={{ flex: 1, color: '#0f172a', paddingVertical: 10, fontSize: 13 }}
            />
          </View>
          <Button
            title="Add Faculty"
            onPress={() => setModalVisible(true)}
            icon={<Plus size={16} color="#ffffff" />}
          />
        </View>

        {/* Faculty List */}
        <FlatList
          data={filteredFaculty}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0284c7" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800' }}>
                      {item.fullName || `${item.firstName || ''} ${item.lastName || ''}`.trim() || item.email || 'Faculty'}
                    </Text>
                    <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: '#bae6fd' }}>
                      <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>
                        {item.facultyNumber}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: '#475569', fontSize: 13 }}>{item.designation || 'Faculty'}</Text>
                  {item.departmentName && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Building2 size={13} color="#0ea5e9" style={{ marginRight: 4 }} />
                      <Text style={{ color: '#64748b', fontSize: 12 }}>{item.departmentName}</Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <Mail size={13} color="#64748b" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#64748b', fontSize: 12 }}>{item.email}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => confirmDeleteFaculty(item.id, item.fullName || item.email || 'this faculty member')}
                  style={{
                    padding: 8,
                    backgroundColor: '#fef2f2',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#fecaca',
                  }}
                >
                  <Trash2 size={16} color="#dc2626" />
                </TouchableOpacity>
              </View>

              {/* Assigned Subjects tags */}
              {item.assignedSubjects && item.assignedSubjects.length > 0 && (
                <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e0f2fe', flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {item.assignedSubjects.map((sub) => (
                    <View key={sub.id} style={{ backgroundColor: '#f0f9ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#bae6fd' }}>
                      <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '600' }}>
                        {sub.code} - {sub.name}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </Card>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <User size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
              <Text style={{ color: '#475569', fontSize: 15, fontWeight: '600' }}>
                {isLoading ? 'Loading faculty list...' : 'No faculty members found.'}
              </Text>
            </View>
          }
        />
      </View>

      {/* Add Faculty Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 }}>
          <Card style={{ maxHeight: '90%', padding: 20 }}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Text style={{ color: '#0f172a', fontSize: 18, fontWeight: '800' }}>
                  Register New Faculty
                </Text>
                <TouchableOpacity
                  onPress={fillSampleFaculty}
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
                      placeholder="e.g. Alan"
                      placeholderTextColor="#94a3b8"
                      style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>LAST NAME *</Text>
                    <TextInput
                      value={lastName}
                      onChangeText={setLastName}
                      placeholder="e.g. Turing"
                      placeholderTextColor="#94a3b8"
                      style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                    />
                  </View>
                </View>

                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>FACULTY ID NUMBER *</Text>
                  <TextInput
                    value={facultyNumber}
                    onChangeText={setFacultyNumber}
                    placeholder="e.g. FAC004"
                    placeholderTextColor="#94a3b8"
                    style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                  />
                </View>

                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>EMAIL ADDRESS *</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="e.g. alan.turing@abc.edu"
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

                <View>
                  <Text style={{ color: '#475569', fontSize: 11, fontWeight: '700', marginBottom: 4 }}>DESIGNATION</Text>
                  <TextInput
                    value={designation}
                    onChangeText={setDesignation}
                    placeholder="e.g. Associate Professor"
                    placeholderTextColor="#94a3b8"
                    style={{ backgroundColor: '#f8fafc', color: '#0f172a', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#bae6fd' }}
                  />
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
                    title="Create Faculty"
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
    </View>
  );
}
