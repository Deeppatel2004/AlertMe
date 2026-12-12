export const CATEGORIES = [
  { value: 'birthday', label: 'Birthday', emoji: '🎂' },
  { value: 'vehicle_puc', label: 'Vehicle PUC', emoji: '🚗' },
  { value: 'vehicle_insurance', label: 'Vehicle Insurance', emoji: '🛡️' },
  { value: 'driving_licence', label: 'Driving Licence', emoji: '🪪' },
  { value: 'passport', label: 'Passport', emoji: '🛂' },
  { value: 'document_expiry', label: 'Document Expiry', emoji: '📄' },
  { value: 'bill_payment', label: 'Bill / Payment', emoji: '💳' },
  { value: 'medical', label: 'Medical Appointment', emoji: '🩺' },
  { value: 'personal_event', label: 'Personal Event', emoji: '🎉' },
  { value: 'custom', label: 'Custom', emoji: '📌' },
];

export const getCategory = (value) =>
  CATEGORIES.find((c) => c.value === value) || CATEGORIES[CATEGORIES.length - 1];