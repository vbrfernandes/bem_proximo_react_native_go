
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './AuthField.styles';

type AuthFieldProps = {
  kind: 'email' | 'password';
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
};

export function AuthField({
  kind,
  value,
  onChangeText,
  error,
}: AuthFieldProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = kind === 'password';

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.field,
          error ? styles.fieldError : null,
        ]}
      >
        <SymbolView
          name={
            isPassword
              ? { ios: 'lock', android: 'lock', web: 'lock' }
              : { ios: 'envelope', android: 'mail', web: 'mail' }
          }
          size={23}
          tintColor={UI.muted}
        />

        <TextInput
          style={styles.input}
          accessibilityLabel={isPassword ? 'Senha' : 'E-mail'}
          placeholder={isPassword ? 'Senha' : 'E-mail'}
          placeholderTextColor={UI.muted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isPassword && !passwordVisible}
          keyboardType={isPassword ? 'default' : 'email-address'}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isPassword ? 'current-password' : 'email'}
        />

        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible ? 'Ocultar senha' : 'Mostrar senha'
            }
            onPress={() => setPasswordVisible((previous) => !previous)}
            style={styles.visibilityButton}
          >
            <SymbolView
              name={
                passwordVisible
                  ? {
                      ios: 'eye.slash',
                      android: 'visibility_off',
                      web: 'visibility_off',
                    }
                  : {
                      ios: 'eye',
                      android: 'visibility',
                      web: 'visibility',
                    }
              }
              size={24}
              tintColor={UI.muted}
            />
          </Pressable>
        )}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );
}
