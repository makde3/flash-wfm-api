import { createElement } from 'react';
import { Platform, View } from 'react-native';

const TRACE = `
  <rect x="4" y="4" width="92" height="92" rx="22" fill="#16273B"></rect>
  <path d="M18 24 H42 V34 H28 V45 H38 V55 H28 V66 H42 V76 H18 Z" fill="#FFFFFF"></path>
  <path d="M47 24 H81 V34 L59.5 66 H81 V76 H47 V66 L68.5 34 H47 Z" fill="#FFFFFF"></path>
  <line x1="22" y1="74" x2="43" y2="50" stroke="#F59E0B" stroke-width="3.2" stroke-dasharray="5.2 3.7" stroke-linecap="butt"></line>
  <line x1="43" y1="50" x2="53" y2="60" stroke="#F59E0B" stroke-width="3.2" stroke-dasharray="0 3.87 6.4 3.87" stroke-linecap="butt"></line>
  <line x1="53" y1="60" x2="74" y2="36" stroke="#F59E0B" stroke-width="3.2" stroke-dasharray="5.2 3.7" stroke-linecap="butt"></line>
  <polygon points="81.4,27.6 77.9,39.8 69.7,32.6" fill="#F59E0B"></polygon>
`;

export default function LogoEz({ size = 44 }: { size?: number }) {
  if (Platform.OS !== 'web') {
    return <View style={{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: '#16273B' }} accessibilityLabel="E-Z Forecast" />;
  }
  return (
    <View style={{ width: size, height: size }} accessibilityLabel="E-Z Forecast">
      {createElement('svg', {
        viewBox: '0 0 100 100',
        width: size,
        height: size,
        fill: 'none',
        xmlns: 'http://www.w3.org/2000/svg',
        role: 'img',
        'aria-label': 'E-Z Forecast',
        dangerouslySetInnerHTML: { __html: TRACE },
      })}
    </View>
  );
}
