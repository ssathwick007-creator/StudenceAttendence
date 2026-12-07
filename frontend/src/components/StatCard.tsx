import React from 'react';
import { View, Text } from 'react-native';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  accentColor?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  accentColor = '#0284c7',
}) => {
  return (
    <View
      style={{
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#bae6fd',
        flex: 1,
        minWidth: 140,
        position: 'relative',
        overflow: 'hidden',
        shadowColor: '#0284c7',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3.5,
          backgroundColor: accentColor,
        }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: '#64748b', fontSize: 13, fontWeight: '600', flex: 1 }}>{title}</Text>
        {icon && (
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: '#f0f9ff',
              borderWidth: 1,
              borderColor: '#e0f2fe',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </View>
        )}
      </View>
      <Text style={{ color: '#0f172a', fontSize: 24, fontWeight: '800', marginTop: 8 }}>
        {value}
      </Text>
      {subtitle && (
        <Text style={{ color: '#64748b', fontSize: 11, marginTop: 4, fontWeight: '500' }}>
          {subtitle}
        </Text>
      )}
    </View>
  );
};
