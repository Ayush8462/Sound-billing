export type BillStatus = 'Paid' | 'Partial' | 'Unpaid' | 'Quotation';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Mixed';
export type DiscountType = 'flat' | 'percent';

export type EquipmentCategory =
  | 'Speakers & Bass'
  | 'Mixers & Consoles'
  | 'Microphones'
  | 'Amplifiers & Power'
  | 'Lighting & FX'
  | 'DJ & Crew'
  | 'Cables & Rigging'
  | 'Transport';

export type LabourRole =
  | 'Sound Operator'
  | 'DJ Artist'
  | 'Helper / Loader'
  | 'Light Technician'
  | 'Driver'
  | 'Rigger';

export type ExpenseCategory =
  | 'Transport & Fuel'
  | 'Generator Diesel'
  | 'Equipment Repair'
  | 'Sub-Rental'
  | 'Crew Food & Tea'
  | 'Cables & Accessories'
  | 'Warehouse / Rent'
  | 'Other';

export interface BusinessProfile {
  businessName: string;
  tagline: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  gstNumber: string;
  upiId: string;
  bankDetails: string;
  currencySymbol: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  termsAndConditions: string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  unit: string;
  defaultRate: number;
  stockQty: number;
  notes?: string;
}

export interface BillLineItem {
  id: string;
  equipmentId?: string;
  name: string;
  category: string;
  qty: number;
  days: number;
  rate: number;
  unit: string;
}

export interface CustomerBill {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  updatedAt: string;
  status: BillStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  eventName: string;
  eventType: string;
  eventVenue: string;
  eventDate: string;
  returnDate: string;
  items: BillLineItem[];
  discountType: DiscountType;
  discountValue: number;
  taxPercent: number;
  transportCharge: number;
  advancePaid: number;
  paymentMode: PaymentMode;
  notes: string;
  internalNotes: string;
}

export interface LabourEntry {
  id: string;
  date: string;
  workerName: string;
  role: LabourRole;
  billId?: string;
  daysOrShifts: number;
  ratePerShift: number;
  totalAmount: number;
  paidAmount: number;
  status: 'Paid' | 'Pending';
  paymentMode: PaymentMode;
  notes: string;
}

export interface ExpenseEntry {
  id: string;
  date: string;
  title: string;
  category: ExpenseCategory;
  billId?: string;
  amount: number;
  paymentMode: PaymentMode;
  vendorName: string;
  notes: string;
}

export interface AppData {
  profile: BusinessProfile;
  equipment: EquipmentItem[];
  bills: CustomerBill[];
  labour: LabourEntry[];
  expenses: ExpenseEntry[];
}

export type ActiveTab =
  | 'builder'
  | 'bills'
  | 'tally'
  | 'labour'
  | 'equipment'
  | 'dashboard'
  | 'settings';
