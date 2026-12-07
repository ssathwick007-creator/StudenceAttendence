import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Building2,
  GraduationCap,
  BookOpen,
  ArrowRight,
  Sparkles,
} from 'lucide-react-native';
import { useAuth } from '../../src/store/authContext';
import { Card } from '../../src/components/Card';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin Demo',
    subtitle: 'Full Portal',
    email: 'admin@abc.edu',
    password: 'Password123!',
    accent: '#0284c7',
    bg: '#e0f2fe',
  },
  {
    label: 'Faculty Demo',
    subtitle: 'Live Class',
    email: 'faculty1@abc.edu',
    password: 'Password123!',
    accent: '#0ea5e9',
    bg: '#f0f9ff',
  },
  {
    label: 'Student Demo',
    subtitle: 'Face & Logs',
    email: 'stu001@abc.edu',
    password: 'Password123!',
    accent: '#059669',
    bg: '#ecfdf5',
  },
];

export default function LoginScreen() {
  const { login, register } = useAuth();
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);

  // Sign In & Registration form states
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setIsRegisterMode(false);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMessage(null);
  };

  const fillSampleSignup = () => {
    const tag = Math.floor(100 + Math.random() * 900);
    setOrganizationName(`Skyline University ${tag}`);
    setFirstName('Aarav');
    setLastName('Sharma');
    setEmail(`admin${tag}@skyline.edu`);
    setPassword('Password123!');
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter your password.');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage(null);

      if (isRegisterMode) {
        if (!firstName.trim() || !lastName.trim()) {
          setErrorMessage('Please enter your first and last name.');
          return;
        }

        await register({
          email: email.trim(),
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          organizationName: organizationName.trim() || undefined,
        });
      } else {
        await login(email.trim(), password);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Operation failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: '#f0f9ff' }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
          maxWidth: 520,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        {/* App Hero Branding */}
        <View style={{ alignItems: 'center', marginBottom: 26 }}>
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: 24,
              backgroundColor: '#ffffff',
              justifyContent: 'center',
              alignItems: 'center',
              borderWidth: 2,
              borderColor: '#38bdf8',
              marginBottom: 16,
              shadowColor: '#0284c7',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.16,
              shadowRadius: 14,
              elevation: 4,
            }}
          >
            <ShieldCheck size={38} color="#0284c7" />
          </View>
          <Text style={{ color: '#0f172a', fontSize: 27, fontWeight: '900', letterSpacing: 0.3 }}>
            Smart Attendance
          </Text>
          <Text style={{ color: '#475569', fontSize: 13, marginTop: 4, textAlign: 'center' }}>
            Face Recognition Biometric Attendance System
          </Text>
        </View>

        <Card style={{ padding: 24, borderColor: '#bae6fd', backgroundColor: '#ffffff' }}>
          {/* Top Switcher: Sign In vs Admin Signup */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#f0f9ff',
              borderRadius: 12,
              padding: 4,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: '#bae6fd',
            }}
          >
            <TouchableOpacity
              onPress={() => {
                setIsRegisterMode(false);
                setErrorMessage(null);
              }}
              style={{
                flex: 1,
                paddingVertical: 10,
                alignItems: 'center',
                backgroundColor: !isRegisterMode ? '#0284c7' : 'transparent',
                borderRadius: 8,
              }}
            >
              <Text
                style={{
                  color: !isRegisterMode ? '#ffffff' : '#64748b',
                  fontSize: 13,
                  fontWeight: '700',
                }}
              >
                Sign In
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setIsRegisterMode(true);
                setErrorMessage(null);
              }}
              style={{
                flex: 1,
                paddingVertical: 10,
                alignItems: 'center',
                backgroundColor: isRegisterMode ? '#0284c7' : 'transparent',
                borderRadius: 8,
              }}
            >
              <Text
                style={{
                  color: isRegisterMode ? '#ffffff' : '#64748b',
                  fontSize: 13,
                  fontWeight: '700',
                }}
              >
                Admin Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          {errorMessage && (
            <View
              style={{
                backgroundColor: '#fef2f2',
                borderWidth: 1,
                borderColor: '#fca5a5',
                padding: 12,
                borderRadius: 10,
                marginBottom: 16,
              }}
            >
              <Text style={{ color: '#dc2626', fontSize: 13, fontWeight: '600' }}>{errorMessage}</Text>
            </View>
          )}

          {/* Admin Registration Fields */}
          {isRegisterMode && (
            <>
              <TouchableOpacity
                onPress={fillSampleSignup}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  alignSelf: 'flex-end',
                  backgroundColor: '#e0f2fe',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: '#7dd3fc',
                  marginBottom: 12,
                }}
              >
                <Sparkles size={13} color="#0284c7" style={{ marginRight: 5 }} />
                <Text style={{ color: '#0284c7', fontSize: 11, fontWeight: '700' }}>Fill Sample Institution</Text>
              </TouchableOpacity>

              <View style={{ marginBottom: 14 }}>
                <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
                  INSTITUTION / UNIVERSITY NAME
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#f8fafc',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#bae6fd',
                    paddingHorizontal: 12,
                  }}
                >
                  <Building2 size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
                  <TextInput
                    value={organizationName}
                    onChangeText={setOrganizationName}
                    placeholder="e.g. Apex Institute of Technology"
                    placeholderTextColor="#94a3b8"
                    style={{ flex: 1, paddingVertical: 12, color: '#0f172a', fontSize: 14 }}
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
                    ADMIN FIRST NAME
                  </Text>
                  <TextInput
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="e.g. John"
                    placeholderTextColor="#94a3b8"
                    style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#bae6fd',
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      color: '#0f172a',
                      fontSize: 14,
                    }}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
                    ADMIN LAST NAME
                  </Text>
                  <TextInput
                    value={lastName}
                    onChangeText={setLastName}
                    placeholder="e.g. Doe"
                    placeholderTextColor="#94a3b8"
                    style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#bae6fd',
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      color: '#0f172a',
                      fontSize: 14,
                    }}
                  />
                </View>
              </View>
            </>
          )}

          {/* Email Input */}
          <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
            {isRegisterMode ? 'ADMIN WORK EMAIL' : 'EMAIL ADDRESS'}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#f8fafc',
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#bae6fd',
              paddingHorizontal: 12,
              marginBottom: 16,
            }}
          >
            <Mail size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={isRegisterMode ? 'admin@university.edu' : 'name@institution.edu'}
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              keyboardType="email-address"
              style={{ flex: 1, paddingVertical: 12, color: '#0f172a', fontSize: 14 }}
            />
          </View>

          {/* Password Input */}
          <Text style={{ color: '#475569', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
            PASSWORD
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#f8fafc',
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#bae6fd',
              paddingHorizontal: 12,
              marginBottom: 22,
            }}
          >
            <Lock size={18} color="#0ea5e9" style={{ marginRight: 8 }} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="#94a3b8"
              secureTextEntry={!showPassword}
              style={{ flex: 1, paddingVertical: 12, color: '#0f172a', fontSize: 14 }}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
              {showPassword ? <EyeOff size={18} color="#64748b" /> : <Eye size={18} color="#64748b" />}
            </TouchableOpacity>
          </View>

          {/* Action Button */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isLoading}
            style={{
              backgroundColor: '#0284c7',
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 8,
              shadowColor: '#0284c7',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 8,
              elevation: 3,
              opacity: isLoading ? 0.7 : 1,
            }}
          >
            <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '800', letterSpacing: 0.4 }}>
              {isLoading
                ? 'Authenticating...'
                : isRegisterMode
                ? 'Register Institution & Admin'
                : 'Sign In'}
            </Text>
            {!isLoading && <ArrowRight size={18} color="#ffffff" />}
          </TouchableOpacity>
        </Card>

        {/* Quick Sample Demo Accounts */}
        {!isRegisterMode && (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              borderWidth: 1,
              borderColor: '#bae6fd',
              padding: 16,
              marginBottom: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
              <Sparkles size={14} color="#0284c7" style={{ marginRight: 6 }} />
              <Text
                style={{
                  color: '#0284c7',
                  fontSize: 11,
                  fontWeight: '800',
                  letterSpacing: 0.7,
                }}
              >
                QUICK SAMPLE ACCOUNTS (TAP TO FILL)
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              {DEMO_ACCOUNTS.map((acct) => (
                <TouchableOpacity
                  key={acct.email}
                  onPress={() => fillDemoAccount(acct.email, acct.password)}
                  style={{
                    flex: 1,
                    backgroundColor: acct.bg,
                    borderWidth: 1,
                    borderColor: '#bae6fd',
                    borderRadius: 12,
                    paddingVertical: 10,
                    paddingHorizontal: 8,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: acct.accent, fontSize: 12, fontWeight: '800' }}>{acct.label}</Text>
                  <Text style={{ color: '#475569', fontSize: 10, marginTop: 2 }}>{acct.subtitle}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Roles Indicator Card */}
        {!isRegisterMode && (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              borderWidth: 1,
              borderColor: '#e0f2fe',
              padding: 16,
            }}
          >
            <Text
              style={{
                color: '#64748b',
                fontSize: 11,
                fontWeight: '800',
                letterSpacing: 0.8,
                marginBottom: 12,
                textAlign: 'center',
              }}
            >
              PORTAL ACCESS DESTINATIONS
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: '#e0f2fe',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 6,
                  }}
                >
                  <Building2 size={18} color="#0284c7" />
                </View>
                <Text style={{ color: '#0f172a', fontSize: 12, fontWeight: '700' }}>Admin</Text>
                <Text style={{ color: '#64748b', fontSize: 10, textAlign: 'center', marginTop: 2 }}>
                  Institutional Mgmt
                </Text>
              </View>

              <View style={{ flex: 1, alignItems: 'center' }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: '#f0f9ff',
                    borderWidth: 1,
                    borderColor: '#bae6fd',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 6,
                  }}
                >
                  <BookOpen size={18} color="#0ea5e9" />
                </View>
                <Text style={{ color: '#0f172a', fontSize: 12, fontWeight: '700' }}>Faculty</Text>
                <Text style={{ color: '#64748b', fontSize: 10, textAlign: 'center', marginTop: 2 }}>
                  Live Attendance
                </Text>
              </View>

              <View style={{ flex: 1, alignItems: 'center' }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: '#ecfdf5',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 6,
                  }}
                >
                  <GraduationCap size={18} color="#059669" />
                </View>
                <Text style={{ color: '#0f172a', fontSize: 12, fontWeight: '700' }}>Student</Text>
                <Text style={{ color: '#64748b', fontSize: 10, textAlign: 'center', marginTop: 2 }}>
                  Face & Records
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Note for Faculty & Students */}
        <View style={{ marginTop: 14, alignItems: 'center', paddingHorizontal: 12 }}>
          <Text style={{ color: '#64748b', fontSize: 12, textAlign: 'center', lineHeight: 18 }}>
            Faculty and Student accounts are created by your Institution Administrator from the Admin Dashboard.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
