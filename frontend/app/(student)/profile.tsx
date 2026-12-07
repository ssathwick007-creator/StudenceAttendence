import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/store/authContext';
import { Header } from '../../src/components/Header';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { GraduationCap, Mail, Building2, ShieldCheck, LogOut, Camera } from 'lucide-react-native';

export default function StudentProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: '#f0f9ff' }}>
      <Header title="Student Profile" subtitle="Your university student account" />

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Card style={{ alignItems: 'center', padding: 24, marginBottom: 16 }}>
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              backgroundColor: '#e0f2fe',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 12,
              borderWidth: 2,
              borderColor: '#38bdf8',
            }}
          >
            <GraduationCap size={36} color="#0284c7" />
          </View>
          <Text style={{ color: '#0f172a', fontSize: 20, fontWeight: '800' }}>
            {user?.fullName}
          </Text>
          <View style={{ backgroundColor: '#e0f2fe', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#bae6fd', marginTop: 6 }}>
            <Text style={{ color: '#0284c7', fontSize: 12, fontWeight: '700' }}>
              Student ID: {user?.identificationNumber || 'STU001'}
            </Text>
          </View>
        </Card>

        <Card>
          <Text style={{ color: '#0f172a', fontSize: 16, fontWeight: '800', marginBottom: 16 }}>
            Academic Information
          </Text>

          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Mail size={18} color="#0ea5e9" style={{ marginRight: 12 }} />
              <View>
                <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>INSTITUTION EMAIL</Text>
                <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '500' }}>{user?.email}</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Building2 size={18} color="#0ea5e9" style={{ marginRight: 12 }} />
              <View>
                <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>ORGANIZATION</Text>
                <Text style={{ color: '#0f172a', fontSize: 14, fontWeight: '500' }}>{user?.organizationName || 'ABC University'}</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ShieldCheck size={18} color="#0284c7" style={{ marginRight: 12 }} />
              <View>
                <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>ROLE</Text>
                <Text style={{ color: '#0284c7', fontSize: 14, fontWeight: '700' }}>{user?.role}</Text>
              </View>
            </View>
          </View>
        </Card>

        <Button
          title="Manage Face ID"
          onPress={() => router.push('/(student)/face-registration')}
          variant="outline"
          icon={<Camera size={16} color="#0284c7" />}
          size="lg"
          style={{ marginBottom: 12 }}
        />

        <Button
          title="Sign Out"
          onPress={logout}
          variant="danger"
          icon={<LogOut size={16} color="#ffffff" />}
          size="lg"
        />
      </ScrollView>
    </View>
  );
}
