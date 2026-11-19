import { Pressable, Text } from 'react-native';

import { styles } from './AppButton.styles';

type AppButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
}: AppButtonProps) {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isDanger
          ? styles.danger
          : isPrimary
            ? styles.primary
            : styles.outline,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.text,
          isDanger
            ? styles.dangerText
            : isPrimary
              ? styles.primaryText
              : styles.outlineText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}