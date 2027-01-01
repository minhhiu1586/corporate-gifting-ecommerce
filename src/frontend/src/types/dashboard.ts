export interface DashboardFilters {
  from: string;
  to: string;
  dipLe?: string;
  utmSource?: string;
  nhomCombo?: number;
  tinhThanh?: string;
}
export interface QrReach {
  issuedCodes: number;
  activeOrders: number;
  scannedOrders: number;
  validScans: number;
  suspiciousScans: number;
  rate: number | null;
}
export interface DashboardOverview {
  filters: DashboardFilters;
  doanhThu: number;
  soDon: number;
  aov: number | null;
  conversionRate: number | null;
  cartAbandonRate: number | null;
  qrScanRate: number | null;
  sessions: number;
  convertingSessions: number;
  addToCartSessions: number;
  tienHangThuan: number;
  phiVanChuyen: number;
  phiThietKe: number;
  qrReach: QrReach;
  premium: {
    paidValue: number;
    paidTransactions: number;
    renewals: number;
    activeMembers: number;
    asOfExclusive: string;
  };
  cancellations: {
    automatic: number;
    customer: number;
    refundPendingOrders: number;
  };
  behaviorScope: string;
  revenueBasis: string;
}
export interface OrderDetail {
  id: number;
  code: string;
  createdAt: string;
  status: string;
  source: string;
  paid: boolean;
  total: number;
  lines: { product: string; quantity: number; amount: number }[];
  provinces: string[];
}
export interface DashboardCharts {
  filters: DashboardFilters;
  seasonalSeries: {
    month: string;
    ordersCreated: number;
    paidOrders: number;
    paymentValue: number;
  }[];
  qrReach: QrReach;
  comboBreakdown: {
    maDanhMuc: number;
    name: string;
    dipLe: string;
    boxes: number;
    orders: number;
    lineValue: number;
    designFees: number;
    premiumBoxes: number;
    premiumSelectionRate: number | null;
  }[];
  productBreakdown: {
    maHopQua: number;
    maDanhMuc: number;
    name: string;
    boxes: number;
    orders: number;
    lineValue: number;
    designFees: number;
    premiumBoxes: number;
    premiumSelectionRate: number | null;
  }[];
  geoOrders: {
    name: string;
    orders: number;
    boxes: number;
    longitude: number;
    latitude: number;
  }[];
  utmFunnel: { eventType: string; sessions: number }[];
  attribution: {
    source: string;
    medium: string | null;
    campaign: string | null;
    sessions: number;
    convertingSessions: number;
    orders: number;
    paymentValue: number;
    conversionRate: number | null;
  }[];
  orderStates: { name: string; value: number }[];
  orderDetails: {
    total: number;
    page: number;
    limit: number;
    items: OrderDetail[];
  };
  options: {
    categories: { id: number; name: string; dipLe: string }[];
    sources: string[];
    provinces: string[];
  };
  behaviorScope: string;
}
export interface DashboardSecurity {
  from: string;
  toExclusive: string;
  mucDo: string | null;
  thongKeCanhBao: { name: string; value: number }[];
  danhSachLogMoiNhat: {
    id: number;
    type: string;
    severity: string;
    endpoint: string | null;
    resolved: boolean;
    occurredAt: string;
  }[];
  tyLeLoiHmac: number | null;
  hmacFailures: number;
  hmacRateNote: string;
  unresolved: number;
  failedPayments: number;
  finalizedPayments: number;
  paymentFailureRate: number | null;
  cancellationTypes: { automatic: number; customer: number };
}
