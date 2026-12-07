import React from 'react';
import { View, Text } from 'react-native';
import { AttendanceStatus } from '../types';
import { colors } from '../theme/colors';

interface BadgeProps {
  status: AttendanceStatus | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  size?: 'sm' | 'md' | 'lg';
}

export const Badge: React.FC<BadgeProps> = ({ status, size = 'md' }) => {
  let bg = colors.statusBg.noclass;
  let text = colors.status.noclass;
  let border = text + '40';
  let label = status as string;

  switch (status) {
    case 'PRESENT':
      bg = colors.statusBg.present;
      text = colors.status.present;
      border = text + '40';
      label = 'Present';
      break;
    case 'LATE':
      bg = colors.statusBg.late;
      text = colors.status.late;
      border = text + '40';
      label = 'Late';
      break;
    case 'ABSENT':
      bg = colors.statusBg.absent;
      text = colors.status.absent;
      border = text + '40';
      label = 'Absent';
      break;
    case 'ACTIVE':
      bg = '#e0f2fe';
      text = '#0284c7';
      border = '#7dd3fc';
      label = 'Live Active';
      break;
    case 'COMPLETED':
      bg = '#f1f5f9';
      text = '#475569';
      border = '#cbd5e1';
      label = 'Completed';
      break;
    case 'SCHEDULED':
      bg = '#f0f9ff';
      text = '#0369a1';
      border = '#bae6fd';
      label = 'Scheduled';
      break;
  }

  const px = size === 'sm' ? 8 : size === 'lg' ? 14 : 10;
  const py = size === 'sm' ? 3 : size === 'lg' ? 6 : 4;
  const fontSize = size === 'sm' ? 11 : size === 'lg' ? 14 : 12;

  return (
    <View
      style={{
        backgroundColor: bg,
        paddingHorizontal: px,
        paddingVertical: py,
        borderRadius: 9999,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: border,
      }}
    >
      <Text style={{ color: text, fontWeight: '700', fontSize, textTransform: 'capitalize' }}>
        {label}
      </Text>
    </View>
  );
};
