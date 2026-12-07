import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { LogOut, ArrowLeft } from 'lucide-react-native';
import { useAuth } from '../store/authContext';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, showBack = false }) => {
  const router = useRouter();
  const { user, logout } = useAuth();

  return (
    <View
      style={{
        backgroundColor: '#ffffff',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#bae6fd',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#0284c7',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        {showBack && (
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              padding: 8,
              marginRight: 10,
              backgroundColor: '#f0f9ff',
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#bae6fd',
            }}
          >
            <ArrowLeft size={20} color="#0284c7" />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#0f172a', fontSize: 20, fontWeight: '800', letterSpacing: 0.2 }}>
            {title}
          </Text>
          {subtitle && (
            <Text style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>{subtitle}</Text>
          )}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {user && (
          <View
            style={{
              backgroundColor: '#e0f2fe',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: '#7dd3fc',
            }}
          >
            <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '800' }}>
              {user.role === 'ORGANIZATION_ADMIN' ? 'ADMIN' : user.role}
            </Text>
          </View>
        )}

        <TouchableOpacity
          onPress={logout}
          style={{
            padding: 8,
            backgroundColor: '#fef2f2',
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#fecaca',
          }}
          accessibilityLabel="Sign Out"
        >
          <LogOut size={18} color="#dc2626" />
        </TouchableOpacity>
      </View>
    </View>
  );
};
