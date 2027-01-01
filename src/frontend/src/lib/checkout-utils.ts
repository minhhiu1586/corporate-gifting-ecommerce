import type { AddressResponse, ProvinceResponse } from "@/types/address";
import type { CartResponse } from "@/types/cart";
import type {
  CheckoutDraftData,
  DraftShipment,
  OrderShipmentRequest,
  ShipmentLineRequest,
  ShipmentQuoteItemRequest,
} from "@/types/order";

export interface GeoCoordinates {
  viDo: number;
  kinhDo: number;
}

export const DEFAULT_COORDINATES: GeoCoordinates = {
  viDo: 10.7735,
  kinhDo: 106.7025,
};

export const PROVINCE_COORDINATES: Record<string, GeoCoordinates> = {
  "01": { viDo: 21.0285, kinhDo: 105.8542 }, // Hà Nội
  "02": { viDo: 22.8233, kinhDo: 104.9836 }, // Hà Giang
  "04": { viDo: 22.6657, kinhDo: 106.2579 }, // Cao Bằng
  "06": { viDo: 22.147, kinhDo: 105.8348 }, // Bắc Kạn
  "08": { viDo: 21.8236, kinhDo: 105.2142 }, // Tuyên Quang
  "10": { viDo: 22.4856, kinhDo: 103.9707 }, // Lào Cai
  "11": { viDo: 21.386, kinhDo: 103.023 }, // Điện Biên
  "12": { viDo: 22.3864, kinhDo: 103.4703 }, // Lai Châu
  "14": { viDo: 21.3256, kinhDo: 103.9188 }, // Sơn La
  "15": { viDo: 21.7168, kinhDo: 104.8986 }, // Yên Bái
  "17": { viDo: 20.8172, kinhDo: 105.3376 }, // Hòa Bình
  "19": { viDo: 21.5942, kinhDo: 105.8482 }, // Thái Nguyên
  "20": { viDo: 21.8537, kinhDo: 106.7615 }, // Lạng Sơn
  "22": { viDo: 20.9599, kinhDo: 107.0425 }, // Quảng Ninh
  "24": { viDo: 21.2731, kinhDo: 106.1946 }, // Bắc Giang
  "25": { viDo: 21.3227, kinhDo: 105.402 }, // Phú Thọ
  "26": { viDo: 21.3089, kinhDo: 105.6049 }, // Vĩnh Phúc
  "27": { viDo: 21.1861, kinhDo: 106.0763 }, // Bắc Ninh
  "30": { viDo: 20.9373, kinhDo: 106.3146 }, // Hải Dương
  "31": { viDo: 20.8449, kinhDo: 106.6881 }, // Hải Phòng
  "33": { viDo: 20.6464, kinhDo: 106.0511 }, // Hưng Yên
  "34": { viDo: 20.4463, kinhDo: 106.3366 }, // Thái Bình
  "35": { viDo: 20.5411, kinhDo: 105.9229 }, // Hà Nam
  "36": { viDo: 20.4388, kinhDo: 106.1621 }, // Nam Định
  "37": { viDo: 20.2506, kinhDo: 105.9745 }, // Ninh Bình
  "38": { viDo: 19.8067, kinhDo: 105.7852 }, // Thanh Hóa
  "40": { viDo: 18.6796, kinhDo: 105.6813 }, // Nghệ An
  "42": { viDo: 18.3428, kinhDo: 105.9057 }, // Hà Tĩnh
  "44": { viDo: 17.4689, kinhDo: 106.6223 }, // Quảng Bình
  "45": { viDo: 16.8163, kinhDo: 107.1003 }, // Quảng Trị
  "46": { viDo: 16.4637, kinhDo: 107.5909 }, // Thừa Thiên Huế / Huế
  "48": { viDo: 16.0544, kinhDo: 108.2022 }, // Đà Nẵng
  "49": { viDo: 15.5736, kinhDo: 108.474 }, // Quảng Nam
  "51": { viDo: 15.1214, kinhDo: 108.8044 }, // Quảng Ngãi
  "52": { viDo: 13.782, kinhDo: 109.2197 }, // Bình Định
  "54": { viDo: 13.0955, kinhDo: 109.3209 }, // Phú Yên
  "56": { viDo: 12.2388, kinhDo: 109.1967 }, // Khánh Hòa
  "58": { viDo: 11.5643, kinhDo: 108.9886 }, // Ninh Thuận
  "60": { viDo: 10.9289, kinhDo: 108.1021 }, // Bình Thuận
  "62": { viDo: 14.3497, kinhDo: 108.0005 }, // Kon Tum
  "64": { viDo: 13.9833, kinhDo: 108.0 }, // Gia Lai
  "66": { viDo: 12.6667, kinhDo: 108.05 }, // Đắk Lắk
  "67": { viDo: 12.0042, kinhDo: 107.6907 }, // Đắk Nông
  "68": { viDo: 11.9404, kinhDo: 108.4583 }, // Lâm Đồng
  "70": { viDo: 11.535, kinhDo: 106.8832 }, // Bình Phước
  "72": { viDo: 11.3107, kinhDo: 106.0983 }, // Tây Ninh
  "74": { viDo: 10.9804, kinhDo: 106.6519 }, // Bình Dương
  "75": { viDo: 10.9465, kinhDo: 106.8235 }, // Đồng Nai
  "77": { viDo: 10.4114, kinhDo: 107.1362 }, // Bà Rịa - Vũng Tàu
  "79": { viDo: 10.7735, kinhDo: 106.7025 }, // TP. Hồ Chí Minh
  "80": { viDo: 10.5359, kinhDo: 106.4137 }, // Long An
  "82": { viDo: 10.36, kinhDo: 106.36 }, // Tiền Giang
  "83": { viDo: 10.2434, kinhDo: 106.3758 }, // Bến Tre
  "84": { viDo: 9.9347, kinhDo: 106.3453 }, // Trà Vinh
  "86": { viDo: 10.2537, kinhDo: 105.9722 }, // Vĩnh Long
  "87": { viDo: 10.4563, kinhDo: 105.6327 }, // Đồng Tháp
  "89": { viDo: 10.3864, kinhDo: 105.4352 }, // An Giang
  "91": { viDo: 10.0125, kinhDo: 105.0809 }, // Kiên Giang
  "92": { viDo: 10.0452, kinhDo: 105.7469 }, // Cần Thơ
  "93": { viDo: 9.7845, kinhDo: 105.4701 }, // Hậu Giang
  "94": { viDo: 9.6025, kinhDo: 105.9739 }, // Sóc Trăng
  "95": { viDo: 9.294, kinhDo: 105.7216 }, // Bạc Liêu
  "96": { viDo: 9.1768, kinhDo: 105.1524 }, // Cà Mau
};

export function getProvinceCoordinates(
  maTinh?: string | null
): GeoCoordinates {
  if (!maTinh) {
    return DEFAULT_COORDINATES;
  }
  const normalized = maTinh.trim().padStart(2, "0");
  return PROVINCE_COORDINATES[normalized] ?? DEFAULT_COORDINATES;
}

export function formatIsoDateTimeVi(iso?: string | null): string {
  if (!iso) {
    return "";
  }

  const trimmed = iso.trim();
  if (trimmed.length === 0) {
    return "";
  }

  const fullMatch = /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/.exec(
    trimmed
  );
  if (fullMatch) {
    const [, year, month, day, hour, minute] = fullMatch;
    return `${day}/${month}/${year} ${hour}:${minute}`;
  }

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    return `${day}/${month}/${year}`;
  }

  return trimmed;
}

export function isValidVietnameseTaxCode(mst: string): boolean {
  const trimmed = mst.trim();
  if (trimmed.length === 0 || trimmed.length > 20) {
    return false;
  }
  return /^\d{10}(-\d{3})?$/.test(trimmed);
}

function extractUtmFromStorageValue(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (trimmed.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === "object" && parsed !== null) {
        const record = parsed as Record<string, unknown>;
        const keys = ["utm_source", "utmSource", "nguonUtm", "source"];
        for (const key of keys) {
          const val = record[key];
          if (typeof val === "string" && val.trim().length > 0) {
            return val.trim().slice(0, 80);
          }
        }
      }
    } catch {
      return trimmed.slice(0, 80);
    }
  }

  return trimmed.slice(0, 80);
}

export function getStoredUtmSource(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const queryUtm = params.get("utm_source");
    if (queryUtm && queryUtm.trim().length > 0) {
      return queryUtm.trim().slice(0, 80);
    }
  } catch {
    // Bỏ qua nếu URL không đọc được
  }

  try {
    const sessionVal = extractUtmFromStorageValue(
      window.sessionStorage.getItem("qtv_utm_attribution")
    );
    if (sessionVal) {
      return sessionVal;
    }
  } catch {
    // Bỏ qua nếu sessionStorage bị chặn
  }

  try {
    const localVal = extractUtmFromStorageValue(
      window.localStorage.getItem("qtv_utm_attribution")
    );
    if (localVal) {
      return localVal;
    }
  } catch {
    // Bỏ qua nếu localStorage bị chặn
  }

  return null;
}

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

export function buildOpenStreetMapEmbedUrl(
  viDo: number,
  kinhDo: number
): string {
  const safeLat = isValidLatitude(viDo) ? viDo : DEFAULT_COORDINATES.viDo;
  const safeLng = isValidLongitude(kinhDo) ? kinhDo : DEFAULT_COORDINATES.kinhDo;
  const clampedLat = Math.max(-85, Math.min(85, safeLat));
  const clampedLng = Math.max(-180, Math.min(180, safeLng));

  const delta = 0.01;
  const left = Math.max(-180, clampedLng - delta).toFixed(6);
  const bottom = Math.max(-85, clampedLat - delta).toFixed(6);
  const right = Math.min(180, clampedLng + delta).toFixed(6);
  const top = Math.min(85, clampedLat + delta).toFixed(6);
  const markerLat = clampedLat.toFixed(6);
  const markerLng = clampedLng.toFixed(6);

  return `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${markerLat}%2C${markerLng}`;
}

export interface CheckoutShipmentForm {
  clientId: string;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  diaChiChiTiet: string;
  maTinh: string;
  tinhThanh: string;
  maPhuongXa: string;
  phuongXa: string;
  quanHuyen: string;
  viDo: number;
  kinhDo: number;
  soHopGiao: number;
  phanBo: Record<number, number>;
}

export interface LineAllocationStatus {
  maMucGioHang: number;
  tenHopQua: string;
  required: number;
  allocated: number;
  diff: number;
}

export interface AllocationSummary {
  totalAllocated: number;
  totalRequired: number;
  isMatched: boolean;
  requiresLineAllocation: boolean;
  lineStatuses: LineAllocationStatus[];
}

export function createEmptyShipment(
  clientId: string,
  initialBoxes = 1
): CheckoutShipmentForm {
  return {
    clientId,
    tenNguoiNhan: "",
    sdtNguoiNhan: "",
    diaChiChiTiet: "",
    maTinh: "",
    tinhThanh: "",
    maPhuongXa: "",
    phuongXa: "",
    quanHuyen: "",
    viDo: DEFAULT_COORDINATES.viDo,
    kinhDo: DEFAULT_COORDINATES.kinhDo,
    soHopGiao: Math.max(0, Math.floor(initialBoxes)),
    phanBo: {},
  };
}

export function createShipmentFromAddress(
  clientId: string,
  address: AddressResponse,
  initialBoxes: number
): CheckoutShipmentForm {
  return {
    clientId,
    tenNguoiNhan: address.tenNguoiNhan,
    sdtNguoiNhan: address.sdtNguoiNhan,
    diaChiChiTiet: address.diaChiChiTiet,
    maTinh: address.maTinh,
    tinhThanh: address.tenTinh,
    maPhuongXa: address.maPhuongXa,
    phuongXa: address.tenPhuongXa,
    quanHuyen: "",
    viDo: address.viDo,
    kinhDo: address.kinhDo,
    soHopGiao: Math.max(0, Math.floor(initialBoxes)),
    phanBo: {},
  };
}

export function mapDraftShipmentToForm(
  clientId: string,
  draft: DraftShipment,
  provinces: ReadonlyArray<ProvinceResponse>,
  cart: CartResponse
): CheckoutShipmentForm {
  let maTinh = draft.maTinh?.trim() ?? "";
  let tinhThanh = draft.tinhThanh?.trim() ?? "";

  if (maTinh && !tinhThanh) {
    const matched = provinces.find((p) => p.maTinh === maTinh);
    if (matched) {
      tinhThanh = matched.tenTinh;
    }
  } else if (!maTinh && tinhThanh) {
    const matched = provinces.find(
      (p) => p.tenTinh.toLowerCase() === tinhThanh.toLowerCase()
    );
    if (matched) {
      maTinh = matched.maTinh;
      tinhThanh = matched.tenTinh;
    }
  }

  const fallbackCoords = getProvinceCoordinates(maTinh);
  const viDo =
    typeof draft.viDo === "number" && isValidLatitude(draft.viDo)
      ? draft.viDo
      : fallbackCoords.viDo;
  const kinhDo =
    typeof draft.kinhDo === "number" && isValidLongitude(draft.kinhDo)
      ? draft.kinhDo
      : fallbackCoords.kinhDo;

  const validCartIds = new Set(cart.items.map((item) => item.maMucGioHang));
  const phanBo: Record<number, number> = {};
  if (Array.isArray(draft.phanBo)) {
    for (const entry of draft.phanBo) {
      if (
        validCartIds.has(entry.maMucGioHang) &&
        Number.isFinite(entry.soLuong) &&
        entry.soLuong > 0
      ) {
        phanBo[entry.maMucGioHang] = Math.floor(entry.soLuong);
      }
    }
  }

  const soHopGiao =
    typeof draft.soHopGiao === "number" &&
    Number.isFinite(draft.soHopGiao) &&
    draft.soHopGiao >= 0
      ? Math.floor(draft.soHopGiao)
      : 0;

  return {
    clientId,
    tenNguoiNhan: draft.tenNguoiNhan?.trim() ?? "",
    sdtNguoiNhan: draft.sdtNguoiNhan?.trim() ?? "",
    diaChiChiTiet: draft.diaChiChiTiet?.trim() ?? "",
    maTinh,
    tinhThanh,
    maPhuongXa: draft.maPhuongXa?.trim() ?? "",
    phuongXa: draft.phuongXa?.trim() ?? "",
    quanHuyen: draft.quanHuyen?.trim() ?? "",
    viDo,
    kinhDo,
    soHopGiao,
    phanBo,
  };
}

export function getEffectiveShipmentBoxes(
  shipment: CheckoutShipmentForm,
  cart: CartResponse,
  totalShipments: number
): number {
  if (totalShipments <= 1) {
    return cart.tongSoLuong;
  }

  if (cart.items.length > 1) {
    let total = 0;
    for (const item of cart.items) {
      const qty = shipment.phanBo[item.maMucGioHang] ?? 0;
      if (Number.isFinite(qty) && qty > 0) {
        total += Math.floor(qty);
      }
    }
    return total;
  }

  return Number.isFinite(shipment.soHopGiao) && shipment.soHopGiao > 0
    ? Math.floor(shipment.soHopGiao)
    : 0;
}

export function computeAllocationSummary(
  shipments: ReadonlyArray<CheckoutShipmentForm>,
  cart: CartResponse
): AllocationSummary {
  const totalShipments = shipments.length;
  const requiresLineAllocation = cart.items.length > 1 && totalShipments > 1;

  if (requiresLineAllocation) {
    const lineStatuses: LineAllocationStatus[] = cart.items.map((item) => {
      let allocated = 0;
      for (const shipment of shipments) {
        const qty = shipment.phanBo[item.maMucGioHang] ?? 0;
        if (Number.isFinite(qty) && qty > 0) {
          allocated += Math.floor(qty);
        }
      }
      return {
        maMucGioHang: item.maMucGioHang,
        tenHopQua: item.tenHopQua,
        required: item.soLuong,
        allocated,
        diff: allocated - item.soLuong,
      };
    });

    const totalAllocated = lineStatuses.reduce(
      (sum, line) => sum + line.allocated,
      0
    );
    const isMatched =
      totalAllocated === cart.tongSoLuong &&
      lineStatuses.every((line) => line.diff === 0);

    return {
      totalAllocated,
      totalRequired: cart.tongSoLuong,
      isMatched,
      requiresLineAllocation,
      lineStatuses,
    };
  }

  const totalAllocated = shipments.reduce(
    (sum, shipment) =>
      sum + getEffectiveShipmentBoxes(shipment, cart, totalShipments),
    0
  );

  return {
    totalAllocated,
    totalRequired: cart.tongSoLuong,
    isMatched: totalAllocated === cart.tongSoLuong,
    requiresLineAllocation,
    lineStatuses: [],
  };
}

export function buildQuoteItems(
  shipments: ReadonlyArray<CheckoutShipmentForm>,
  cart: CartResponse
): ShipmentQuoteItemRequest[] | null {
  if (shipments.length === 0) {
    return null;
  }

  const items: ShipmentQuoteItemRequest[] = [];
  for (const shipment of shipments) {
    const tinhThanh = shipment.tinhThanh.trim();
    const soHopGiao = getEffectiveShipmentBoxes(
      shipment,
      cart,
      shipments.length
    );

    if (
      tinhThanh.length === 0 ||
      !isValidLatitude(shipment.viDo) ||
      !isValidLongitude(shipment.kinhDo) ||
      soHopGiao < 1
    ) {
      return null;
    }

    items.push({
      tinhThanh,
      viDo: shipment.viDo,
      kinhDo: shipment.kinhDo,
      soHopGiao,
    });
  }

  return items;
}

export function buildDraftDataFromState(
  shipments: ReadonlyArray<CheckoutShipmentForm>,
  cart: CartResponse,
  options: {
    maVoucher: string | null;
    xuatHoaDonVat: boolean;
    tenCongTyVat: string;
    maSoThueVat: string;
  }
): CheckoutDraftData {
  const requiresLineAllocation = cart.items.length > 1 && shipments.length > 1;

  const draftShipments: DraftShipment[] = shipments.map((shipment) => {
    const soHopGiao = getEffectiveShipmentBoxes(
      shipment,
      cart,
      shipments.length
    );

    const phanBo: ShipmentLineRequest[] | null = requiresLineAllocation
      ? cart.items
          .map((item) => ({
            maMucGioHang: item.maMucGioHang,
            soLuong: Math.max(
              0,
              Math.floor(shipment.phanBo[item.maMucGioHang] ?? 0)
            ),
          }))
          .filter((entry) => entry.soLuong > 0)
      : null;

    return {
      tenNguoiNhan: shipment.tenNguoiNhan.trim() || null,
      sdtNguoiNhan: shipment.sdtNguoiNhan.trim() || null,
      diaChiChiTiet: shipment.diaChiChiTiet.trim() || null,
      maTinh: shipment.maTinh.trim() || null,
      maPhuongXa: shipment.maPhuongXa.trim() || null,
      tinhThanh: shipment.tinhThanh.trim() || null,
      phuongXa: shipment.phuongXa.trim() || null,
      quanHuyen: shipment.quanHuyen.trim() || null,
      viDo: isValidLatitude(shipment.viDo) ? shipment.viDo : null,
      kinhDo: isValidLongitude(shipment.kinhDo) ? shipment.kinhDo : null,
      soHopGiao,
      phanBo,
    };
  });

  return {
    shipments: draftShipments,
    maVoucher: options.maVoucher?.trim() ? options.maVoucher.trim() : null,
    xuatHoaDonVat: options.xuatHoaDonVat,
    tenCongTyVat: options.xuatHoaDonVat
      ? options.tenCongTyVat.trim() || null
      : null,
    maSoThueVat: options.xuatHoaDonVat
      ? options.maSoThueVat.trim() || null
      : null,
  };
}

export function buildOrderShipmentsFromState(
  shipments: ReadonlyArray<CheckoutShipmentForm>,
  cart: CartResponse
): OrderShipmentRequest[] {
  const requiresLineAllocation = cart.items.length > 1 && shipments.length > 1;

  return shipments.map((shipment) => {
    const soHopGiao = getEffectiveShipmentBoxes(
      shipment,
      cart,
      shipments.length
    );

    const phanBo: ShipmentLineRequest[] | null = requiresLineAllocation
      ? cart.items
          .map((item) => ({
            maMucGioHang: item.maMucGioHang,
            soLuong: Math.max(
              0,
              Math.floor(shipment.phanBo[item.maMucGioHang] ?? 0)
            ),
          }))
          .filter((entry) => entry.soLuong > 0)
      : null;

    return {
      tenNguoiNhan: shipment.tenNguoiNhan.trim(),
      sdtNguoiNhan: shipment.sdtNguoiNhan.trim(),
      diaChiChiTiet: shipment.diaChiChiTiet.trim(),
      phuongXa: shipment.phuongXa.trim() || null,
      quanHuyen: shipment.quanHuyen.trim() || null,
      tinhThanh: shipment.tinhThanh.trim(),
      viDo: shipment.viDo,
      kinhDo: shipment.kinhDo,
      soHopGiao,
      phanBo,
    };
  });
}