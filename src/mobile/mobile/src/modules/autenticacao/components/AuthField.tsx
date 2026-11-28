
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './AuthField.styles';


export type AuthFieldKind =
  | 'name'
  | 'email'
  | 'phone'
  | 'document'
  | 'password'
  | 'confirm-password'
  | 'organization-name'
  | 'fantasy-name'
  | 'cnpj'
  | 'responsible-name';



type AuthFieldProps = {
  kind: AuthFieldKind;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  passwordAutoComplete?: 'current-password' | 'new-password';
  placeholder?: string;
  editable?: boolean;
};


const CAMPOS = {
  name: {
    placeholder: 'Nome completo',
    ios: 'person',
    android: 'person',
    keyboard: 'default',
    maxLength: 150,
  },
  email: {
    placeholder: 'E-mail',
    ios: 'envelope',
    android: 'mail',
    keyboard: 'email-address',
    maxLength: 320,
  },
  phone: {
    placeholder: 'Telefone',
    ios: 'phone',
    android: 'call',
    keyboard: 'phone-pad',
    maxLength: 15,
  },
  document: {
    placeholder: 'CPF ou documento',
    ios: 'person.text.rectangle',
    android: 'badge',
    keyboard: 'number-pad',
    maxLength: 14,
  },
  password: {
    placeholder: 'Senha',
    ios: 'lock',
    android: 'lock',
    keyboard: 'default',
    maxLength: 128,
  },
  'confirm-password': {
    placeholder: 'Confirmar senha',
    ios: 'lock',
    android: 'lock',
    keyboard: 'default',
    maxLength: 128,
  },

  'organization-name': {
    placeholder: 'Razão social',
    ios: 'building.2',
    android: 'business',
    keyboard: 'default',
    maxLength: 200,
  },
  'fantasy-name': {
    placeholder: 'Nome fantasia',
    ios: 'building.2',
    android: 'business',
    keyboard: 'default',
    maxLength: 200,
  },
  cnpj: {
    placeholder: 'CNPJ',
    ios: 'person.text.rectangle',
    android: 'badge',
    keyboard: 'default',
    maxLength: 18,
  },
  'responsible-name': {
    placeholder: 'Nome do responsável',
    ios: 'person',
    android: 'person',
    keyboard: 'default',
    maxLength: 150,
  },

} as const;


export function AuthField({
  kind,
  value,
  onChangeText,
  error,
  passwordAutoComplete = 'current-password',
  placeholder,
  editable = true,
}: AuthFieldProps) {

  const [mostrarSenha, setMostrarSenha] = useState(false);

  const config = CAMPOS[kind];
  const campoSenha =
    kind === 'password' || kind === 'confirm-password';


  const autoComplete =
    kind === 'email'
      ? 'email'
      : kind === 'name'
        ? 'name'
        : kind === 'phone'
          ? 'tel'
          : campoSenha
            ? passwordAutoComplete
            : 'off';

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.field,
          error ? styles.fieldError : null,
        ]}
      >
        <SymbolView
          name={{
            ios: config.ios,
            android: config.android,
            web: config.android,
          }}
          size={23}
          tintColor={UI.muted}
        />

        <TextInput
          style={styles.input}
          placeholder={placeholder ?? config.placeholder}
          placeholderTextColor={UI.muted}
          accessibilityLabel={placeholder ?? config.placeholder}
          value={value}
          editable={editable}
          onChangeText={onChangeText}
          keyboardType={config.keyboard as KeyboardTypeOptions}
          maxLength={config.maxLength}
          secureTextEntry={campoSenha && !mostrarSenha}

          autoCapitalize={
            kind === 'cnpj'
              ? 'characters'
              : kind === 'name' ||
                kind === 'organization-name' ||
                kind === 'responsible-name'
                ? 'words'
                : 'none'
          }

          autoCorrect={false}
          autoComplete={autoComplete}
        />

        {campoSenha && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'
            }
            hitSlop={8}
            onPress={() => setMostrarSenha((anterior) => !anterior)}
            style={styles.visibilityButton}
          >
            <SymbolView
              name={
                mostrarSenha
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
