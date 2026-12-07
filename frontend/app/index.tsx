import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { useAuth } from '../src/store/authContext';
import { ShieldCheck, ArrowRight } from 'lucide-react-native';

export default function Index() {
  const { isLoading, token, user } = useAuth();
  const router = useRouter();
  const [showFallback, setShowFallback] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowFallback(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  if (!isLoading) {
    if (token && user) {
      switch (user.role) {
        case 'ORGANIZATION_ADMIN':
          return <Redirect href="/(admin)/dashboard" />;
        case 'FACULTY':
          return <Redirect href="/(faculty)/dashboard" />;
        case 'STUDENT':
          return <Redirect href="/(student)/dashboard" />;
        default:
          return <Redirect href="/(auth)/login" />;
      }
    }
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#f0f9ff',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
      }}
    >
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 26,
          backgroundColor: '#ffffff',
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 2,
          borderColor: '#38bdf8',
          shadowColor: '#0284c7',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.15,
          shadowRadius: 14,
          elevation: 4,
          marginBottom: 20,
        }}
      >
        <ShieldCheck size={48} color="#0284c7" />
      </View>
      <Text style={{ color: '#0f172a', fontSize: 25, fontWeight: '900', letterSpacing: 0.4 }}>
        Smart Attendance
      </Text>
      <Text style={{ color: '#475569', fontSize: 13, marginTop: 6, marginBottom: 24 }}>
        AI Face Biometric Verification Platform
      </Text>
      <ActivityIndicator size="large" color="#0284c7" />

      {showFallback && (
        <TouchableOpacity
          onPress={() => router.replace('/(auth)/login')}
          style={{
            marginTop: 28,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#0284c7',
            paddingVertical: 12,
            paddingHorizontal: 20,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14, marginRight: 8 }}>
            Continue to Login
          </Text>
          <ArrowRight size={16} color="#ffffff" />
        </TouchableOpacity>
      )}
    </View>
  );
}
