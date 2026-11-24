import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
  },
  cardSelecionado: {
    backgroundColor: '#FFF4D6',
    borderColor: UI.orange,
  },
  icone: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.softBackground,
  },
  iconeSelecionado: {
    backgroundColor: '#FFE7A8',
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  linhaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  titulo: {
    fontSize: 18,
    fontWeight: '800',
    color: UI.navy,
  },
  selo: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#E3EEF3',
  },
  seloTexto: {
    fontSize: 11,
    fontWeight: '700',
    color: UI.teal,
  },
  descricao: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9A6700',
  },
  explicacao: {
    fontSize: 13,
    lineHeight: 18,
    color: UI.muted,
  },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: UI.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelecionado: {
    backgroundColor: UI.orange,
    borderColor: UI.orange,
  },
  pressionado: {
    opacity: 0.8,
  },
});
