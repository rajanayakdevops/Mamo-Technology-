// Template configuration and metadata
export const INVOICE_TEMPLATES = [
  {
    id: 'corporate',
    name: 'Corporate Professional',
    description: 'Clean and professional design perfect for B2B and enterprise clients with a strong corporate identity.',
    tags: ['b2b', 'enterprise'],
    features: [
      'Dark blue header with company branding',
      'Professional table styling with clear hierarchy',
      'Modern sans-serif typography',
      'Clean white background',
      'Enterprise-grade appearance'
    ],
    previewImage: '/templates/corporate-preview.jpg', // Will fallback to icon if not found
    colorScheme: {
      primary: '#1e40af',
      secondary: '#3b82f6',
      accent: '#60a5fa',
      background: '#ffffff',
      text: '#1f2937'
    },
    typography: {
      headingFont: 'Inter',
      bodyFont: 'Inter',
      headerSize: '1.5rem',
      bodySize: '0.875rem'
    }
  },
  {
    id: 'minimal',
    name: 'Modern Minimal',
    description: 'Minimalistic layout with lots of whitespace, light gray accents, and thin borders for maximum readability.',
    tags: ['freelance', 'consulting'],
    features: [
      'Lots of whitespace for clean appearance',
      'Light gray accents and subtle borders',
      'Focus on readability and simplicity',
      'Elegant typography choices',
      'Distraction-free design'
    ],
    previewImage: '/templates/minimal-preview.jpg',
    colorScheme: {
      primary: '#6b7280',
      secondary: '#9ca3af',
      accent: '#d1d5db',
      background: '#ffffff',
      text: '#374151'
    },
    typography: {
      headingFont: 'Inter',
      bodyFont: 'Inter',
      headerSize: '1.25rem',
      bodySize: '0.875rem'
    }
  },
  {
    id: 'premium',
    name: 'Premium Executive',
    description: 'Luxury-inspired design with dark header, gold accents, and strong visual hierarchy for high-value invoices.',
    tags: ['consulting', 'enterprise'],
    features: [
      'Dark header with gold accent elements',
      'Strong visual hierarchy and premium feel',
      'Luxury-inspired color palette',
      'Perfect for high-value invoices',
      'Executive-level presentation'
    ],
    previewImage: '/templates/premium-preview.jpg',
    colorScheme: {
      primary: '#92400e',
      secondary: '#d97706',
      accent: '#fbbf24',
      background: '#ffffff',
      text: '#1f2937'
    },
    typography: {
      headingFont: 'Inter',
      bodyFont: 'Inter',
      headerSize: '1.5rem',
      bodySize: '0.875rem'
    }
  },
  {
    id: 'creative',
    name: 'Creative Agency',
    description: 'Modern design with gradient accents, stylish section dividers, and bold typography for creative professionals.',
    tags: ['creative', 'freelance'],
    features: [
      'Modern gradient accents and styling',
      'Stylish section dividers and layout',
      'Bold typography for impact',
      'Perfect for designers and agencies',
      'Creative professional appearance'
    ],
    previewImage: '/templates/creative-preview.jpg',
    colorScheme: {
      primary: '#7c3aed',
      secondary: '#a855f7',
      accent: '#c084fc',
      background: '#ffffff',
      text: '#1f2937'
    },
    typography: {
      headingFont: 'Inter',
      bodyFont: 'Inter',
      headerSize: '1.5rem',
      bodySize: '0.875rem'
    }
  },
  {
    id: 'classic',
    name: 'Elegant Classic',
    description: 'Traditional invoice appearance with refined borders, section separation, and professional serif typography.',
    tags: ['legal', 'finance'],
    features: [
      'Traditional and timeless design',
      'Refined borders and clear sections',
      'Professional serif typography',
      'Perfect for legal and financial firms',
      'Classic professional appearance'
    ],
    previewImage: '/templates/classic-preview.jpg',
    colorScheme: {
      primary: '#059669',
      secondary: '#10b981',
      accent: '#34d399',
      background: '#ffffff',
      text: '#1f2937'
    },
    typography: {
      headingFont: 'Georgia',
      bodyFont: 'Georgia',
      headerSize: '1.5rem',
      bodySize: '0.875rem'
    }
  }
];

// Template utility functions
export function getTemplateById(templateId) {
  return INVOICE_TEMPLATES.find(template => template.id === templateId) || INVOICE_TEMPLATES[0];
}

export function getDefaultTemplate() {
  // Try to get from localStorage first, fallback to corporate
  const saved = localStorage.getItem('lastSelectedInvoiceTemplate');
  if (saved && INVOICE_TEMPLATES.some(t => t.id === saved)) {
    return saved;
  }
  return 'corporate';
}

export function saveTemplatePreference(templateId) {
  localStorage.setItem('lastSelectedInvoiceTemplate', templateId);
}

// Template-specific CSS generation
export function generateTemplateCSS(templateId) {
  const template = getTemplateById(templateId);
  if (!template) return '';

  return `
    .invoice-template-${templateId} {
      --template-primary: ${template.colorScheme.primary};
      --template-secondary: ${template.colorScheme.secondary};
      --template-accent: ${template.colorScheme.accent};
      --template-bg: ${template.colorScheme.background};
      --template-text: ${template.colorScheme.text};
      --template-heading-font: ${template.typography.headingFont};
      --template-body-font: ${template.typography.bodyFont};
      --template-header-size: ${template.typography.headerSize};
      --template-body-size: ${template.typography.bodySize};
    }
  `;
}

// Dark mode compatibility for templates
export const TEMPLATE_DARK_MODE_SUPPORT = {
  corporate: true,
  minimal: true,
  premium: false, // Gold accents work better in light mode
  creative: true,
  classic: false // Traditional serif design works better in light mode
};

// Template recommendation engine
export function getRecommendedTemplate(invoiceType, companyType, invoiceValue) {
  // Business logic to recommend templates based on context
  if (companyType === 'enterprise' || invoiceValue > 50000) {
    return 'premium';
  }
  
  if (companyType === 'creative' || companyType === 'agency') {
    return 'creative';
  }
  
  if (companyType === 'legal' || companyType === 'finance') {
    return 'classic';
  }
  
  if (companyType === 'consulting' || companyType === 'freelance') {
    return 'minimal';
  }
  
  // Default to corporate for B2B
  return 'corporate';
}