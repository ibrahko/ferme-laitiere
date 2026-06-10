export const Colors = {
    // Surfaces
    bg:           '#F7F6F2',
    surface:      '#FFFFFF',
    surface2:     '#F3F2EF',
    divider:      '#E8E6E1',
    border:       '#D4D1CA',
  
    // Textes
    text:         '#1A1917',
    textMuted:    '#6B6963',
    textFaint:    '#B0AEA8',
  
    // Primary (vert prairie)
    primary:      '#2E7D32',
    primaryMid:   '#43A047',
    primaryLight: '#E8F5E9',
  
    // Accent (orange terre)
    accent:       '#E65100',
    accentLight:  '#FFF3E0',
  
    // Success
    success:      '#388E3C',
    successLight: '#E8F5E9',
  
    // Error
    error:        '#C62828',
    errorLight:   '#FFEBEE',
  
    // Warning
    warning:      '#F57F17',
    warningLight: '#FFFDE7',
  
    // Info
    info:         '#1565C0',
    infoLight:    '#E3F2FD',
  } as const;
  
  export const Fonts = {
    sizes: {
      xs:   12,
      sm:   13,
      base: 15,
      md:   16,
      lg:   18,
      xl:   22,
      xxl:  28,
    },
    families: {
      regular:   'Inter-Regular',
      medium:    'Inter-Medium',
      semiBold:  'Inter-SemiBold',
      bold:      'Inter-Bold',
      display:   'Nunito-Bold',
      displayXL: 'Nunito-ExtraBold',
    },
  } as const;
  
  export const Spacing = {
    xs:  4,
    sm:  8,
    md:  16,
    lg:  24,
    xl:  32,
    xxl: 48,
  } as const;
  
  export const Radius = {
    sm:   6,
    md:   10,
    lg:   16,
    xl:   24,
    full: 9999,
  } as const;
  
  export const Shadows = {
    sm: {
      shadowColor:   '#1A1917',
      shadowOffset:  { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius:  3,
      elevation:     2,
    },
    md: {
      shadowColor:   '#1A1917',
      shadowOffset:  { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius:  8,
      elevation:     4,
    },
    lg: {
      shadowColor:   '#1A1917',
      shadowOffset:  { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius:  16,
      elevation:     8,
    },
  } as const;