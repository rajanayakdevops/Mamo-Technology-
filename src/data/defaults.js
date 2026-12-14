const today = new Date().toISOString().slice(0, 10);

export const currencyOptions = [
  { code: "INR", label: "INR", locale: "en-IN", symbol: "₹", rate: 1,    suffix: "Only" },
  { code: "USD", label: "USD", locale: "en-US", symbol: "$", rate: 83.1,  suffix: "Only" },
  { code: "EUR", label: "EUR", locale: "de-DE", symbol: "€", rate: 90.4,  suffix: "Only" },
];

export const UNIT_OPTIONS = ["Service", "Nos", "Hours", "Kg", "Pcs", "Ltr", "Mtr", "Box", "Set", "Job"];

export const PAYMENT_MODES = ["Bank Transfer", "UPI", "Cheque", "Cash", "Online", "Other"];

export const INVOICE_TYPES = [
  { value: "gst",         label: "GST Invoice" },
  { value: "export_lut",  label: "Export Invoice (LUT)" },
  { value: "export_igst", label: "Export Invoice (IGST)" },
  { value: "proforma",    label: "Proforma Invoice" },
  { value: "po",          label: "PO Invoice" },
];

export const defaultCompanyProfile = {
  logo: "",
  qrCode: "",
  name: "MaMo TechnoLabs LLP",
  tagline: "",
  addressLine1: "Ground floor Nalini house Near Dawat Restaurant Manjalpur,",
  addressLine2: "Vadodara 390011, Gujarat, India.",
  email: "info@mamotechnolabs.com",
  phone: "+91 9527321128",
  website: "",
  gst: "",
  pan: "",
  cin: "",
  lut: "",
  iec: "",
  udyam: "",
  llpId: "",
  purposeCodes: "",
  accountType: "Current A/c",
  bankName: "ICICI Bank Ltd",
  accountNumber: "085305003171",
  branch: "Manjalpur",
  bankAddress: "",
  pincode: "",
  ifsc: "ICIC0000853",
  swiftCode: "ICICNBBCTSI",
  iban: "",
  city: "Vadodara",
  state: "Gujarat",
  stateCode: "",
  sellerStateCode: "",
  sellerStateName: "",
  country: "India",
  signatory: "",
  signatureImage: "",
  defaultDeclaration: "Export of services under LUT without payment of IGST as per Section 16 of the IGST Act, 2017",
};

export const defaultBankAccount = () => ({
  id: `bank-${crypto.randomUUID()}`,
  label: "",          // e.g. "HDFC Current A/c"
  beneficiary: "",
  bankName: "",
  accountNumber: "",
  ifsc: "",
  branch: "",
  bankAddress: "",
  pincode: "",
  swiftCode: "",
  city: "",
  state: "",
  country: "India",
  isDefault: false,
});

export const defaultItem = () => ({
  id: `item-${crypto.randomUUID()}`,
  description: "",
  details: "",
  sac: "",
  hsn: "",
  quantity: 1,
  unit: "Service",
  rateInr: 0,
  discountPct: 0,
  discountAmt: 0,
});

export const defaultInvoice = {
  id: `INV-${Date.now()}`,
  invoiceType: "standard", // "standard" | "po"
  invoiceSubtype: "gst",   // "gst" | "export_lut" | "export_igst" | "proforma" | "po"
  invoiceNumber: "",
  invoiceDate: today,
  dueDate: today,
  referenceNumber: "",
  deliveryNote: "",
  ewayBillNumber: "",

  // PO fields (po type only)
  poNumber: "",
  poDate: "",
  poAmount: "",

  // Currency & export
  currency: "USD",
  exchangeRate: 83.1,
  placeOfSupply: "",
  placeOfSupplyCode: "",
  countryOfSupply: "India",
  exportType: "lut",   // "lut" | "igst"
  lutNumber: "",

  // Tax
  gstRate: 0,
  taxType: "",         // "INTRA_STATE" | "INTER_STATE"
  taxMode: "inter",

  // Totals overrides
  additionalCharges: 0,
  additionalChargesLabel: "Shipping & Handling",
  roundOff: 0,

  // Payment
  paymentTerms: "Immediate",
  paymentMode: "Bank Transfer",
  paymentStatus: "Unpaid", // "Unpaid" | "Paid" | "Partial"

  // State/GST meta
  state: "",
  gstCode: "",

  // Buyer
  buyer: {
    customerName: "",
    companyName: "",
    registrationId: "",
    addressLine1: "",
    state: "",
    stateCode: "",
    country: "",
    taxId: "",
    contactPerson: "",
    phone: "",
    mobile: "",
    email: "",
  },

  // Consignee
  consignee: {
    sameAsBuyer: false,
    customerName: "",
    companyName: "",
    addressLine1: "",
    state: "",
    stateCode: "",
    country: "",
    taxId: "",
    mobile: "",
  },

  items: [defaultItem()],

  declaration: "",
  notes: "",
  showQr: false,
  showPaymentStatus: true,
  invoiceTemplate: "classic",  // "classic" | "modern"

  // Service linkage
  serviceId: null,
  serviceName: null,

  // Invoice title (editable)
  invoiceTitle: "",
  invoiceSubtitle: "",

  // Bank account selection
  selectedBankAccountId: "",
};
