import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, View, ViewStyle } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
}) => {
  let bgColor = '#0284c7';
  let textColor = '#ffffff';
  let borderColor = 'transparent';
  let borderWidth = 0;

  switch (variant) {
    case 'secondary':
      bgColor = '#e0f2fe';
      textColor = '#0369a1';
      borderColor = '#bae6fd';
      borderWidth = 1;
      break;
    case 'danger':
      bgColor = '#dc2626';
      textColor = '#ffffff';
      break;
    case 'success':
      bgColor = '#059669';
      textColor = '#ffffff';
      break;
    case 'outline':
      bgColor = '#ffffff';
      textColor = '#0284c7';
      borderColor = '#0284c7';
      borderWidth = 1.5;
      break;
  }

  const py = size === 'sm' ? 9 : size === 'lg' ? 15 : 12;
  const px = size === 'sm' ? 12 : size === 'lg' ? 24 : 18;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.82}
      style={[
        {
          backgroundColor: disabled ? '#94a3b8' : bgColor,
          paddingVertical: py,
          paddingHorizontal: px,
          borderRadius: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth,
          borderColor: disabled ? 'transparent' : borderColor,
          opacity: disabled ? 0.65 : 1,
          shadowColor: variant === 'primary' ? '#0284c7' : 'transparent',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: variant === 'primary' ? 0.18 : 0,
          shadowRadius: 6,
          elevation: variant === 'primary' ? 2 : 0,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
          <Text style={{ color: textColor, fontWeight: '700', fontSize, textAlign: 'center' }}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};
