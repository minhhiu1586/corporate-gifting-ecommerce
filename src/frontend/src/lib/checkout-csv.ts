import { getProvinceCoordinates } from "@/lib/checkout-utils";
import type { ProvinceResponse, WardResponse } from "@/types/address";

export interface ParsedCsvShipmentRow {
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  maTinh: string;
  tinhThanh: string;
  phuongXaRaw: string;
  diaChiChiTiet: string;
  soHopGiao: number;
  emailNhanThiep: string;
  viDo: number;
  kinhDo: number;
}

export interface CsvImportResult {
  rows: ParsedCsvShipmentRow[];
  errors: string[];
}

const CSV_TEMPLATE_CONTENT = [
  "tenNguoiNhan,sdtNguoiNhan,tinhThanh,phuongXa,diaChiChiTiet,soHopGiao,emailNhanThiep",
  '"Nguyễn Văn An",0901234567,"Thành phố Hồ Chí Minh","Phường Bến Nghé","12 Lê Lợi",2,an@example.com',
  '"Trần Thị Bình",0912345678,"Thành phố Hà Nội","Phường Tràng Tiền","45 Hai Bà Trưng",3,binh@example.com',
].join("\r\n");

export function buildCheckoutCsvTemplate(): string {
  return `\uFEFF${CSV_TEMPLATE_CONTENT}\r\n`;
}

export function normalizeLocationKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\b(thanh pho|tp\.?|tinh|phuong|xa|thi tran|quan|huyen|q\.?)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function detectDelimiter(headerLine: string): string {
  const commaCount = (headerLine.match(/,/g) ?? []).length;
  const semicolonCount = (headerLine.match(/;/g) ?? []).length;
  return semicolonCount > commaCount ? ";" : ",";
}

function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = detectDelimiter(firstLine);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i += 1;
      }
      row.push(cell.trim());
      if (row.some((item) => item.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((item) => item.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function resolveColumnMap(headers: string[]) {
  const normalized = headers.map(normalizeHeader);
  const findIndex = (candidates: string[]) =>
    normalized.findIndex((header) => candidates.includes(header));

  return {
    name: findIndex(["tennguoinhan", "nguoinhan", "hoten", "ten", "name"]),
    phone: findIndex(["sdtnguoinhan", "sodienthoai", "sdt", "dienthoai", "phone"]),
    province: findIndex(["tinhthanh", "tinhthanhpho", "tinh", "thanhpho", "province"]),
    ward: findIndex(["phuongxa", "phuong", "xa", "ward"]),
    detail: findIndex(["diachichitiet", "diachicuthe", "diachi", "address"]),
    boxes: findIndex(["sohopgiao", "sohop", "soluong", "boxes", "qty"]),
    email: findIndex(["emailnhanthiep", "email", "emailnguoinhan"]),
  };
}

export function matchProvinceByName(
  input: string,
  provinces: ReadonlyArray<ProvinceResponse>
): ProvinceResponse | null {
  const target = normalizeLocationKey(input);
  if (!target) return null;

  const exact = provinces.find((p) => normalizeLocationKey(p.tenTinh) === target);
  if (exact) return exact;

  if (target === "hcm" || target === "tphcm" || target === "sai gon") {
    return provinces.find((p) => p.maTinh === "79") ?? null;
  }
  if (target === "hn") {
    return provinces.find((p) => p.maTinh === "01") ?? null;
  }

  return (
    provinces.find((p) => {
      const candidate = normalizeLocationKey(p.tenTinh);
      return candidate.includes(target) || target.includes(candidate);
    }) ?? null
  );
}

export function matchWardByName(
  input: string,
  wards: ReadonlyArray<WardResponse>
): WardResponse | null {
  const target = normalizeLocationKey(input);
  if (!target) return null;

  const exact = wards.find((w) => normalizeLocationKey(w.tenPhuongXa) === target);
  if (exact) return exact;

  return (
    wards.find((w) => {
      const candidate = normalizeLocationKey(w.tenPhuongXa);
      return candidate.includes(target) || target.includes(candidate);
    }) ?? null
  );
}

export function parseCheckoutCsv(
  rawText: string,
  provinces: ReadonlyArray<ProvinceResponse>
): CsvImportResult {
  const matrix = parseCsvMatrix(rawText);
  if (matrix.length < 2) {
    return { rows: [], errors: ["Tệp CSV cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu."] };
  }

  const col = resolveColumnMap(matrix[0]);
  if (col.name === -1 || col.phone === -1 || col.detail === -1 || col.boxes === -1) {
    return {
      rows: [],
      errors: [
        "Thiếu cột bắt buộc. Hãy tải tệp CSV mẫu để giữ đúng tên cột.",
      ],
    };
  }

  const rows: ParsedCsvShipmentRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const lineNo = i + 1;
    const cols = matrix[i];
    const read = (index: number) => (index >= 0 && index < cols.length ? cols[index].trim() : "");

    const tenNguoiNhan = read(col.name);
    const sdtNguoiNhan = read(col.phone).replace(/\s+/g, "");
    const tinhRaw = read(col.province);
    const phuongXaRaw = read(col.ward);
    const diaChiChiTiet = read(col.detail);
    const boxesRaw = read(col.boxes);
    const emailNhanThiep = read(col.email);

    if (tenNguoiNhan.length < 2) {
      errors.push(`Dòng ${lineNo}: thiếu tên người nhận.`);
      continue;
    }
    if (sdtNguoiNhan.length < 8) {
      errors.push(`Dòng ${lineNo}: số điện thoại chưa hợp lệ.`);
      continue;
    }
    if (diaChiChiTiet.length < 2) {
      errors.push(`Dòng ${lineNo}: thiếu địa chỉ cụ thể.`);
      continue;
    }

    const parsedBoxes = Number.parseInt(boxesRaw, 10);
    if (!Number.isInteger(parsedBoxes) || parsedBoxes < 1) {
      errors.push(`Dòng ${lineNo}: số hộp giao phải là số nguyên lớn hơn 0.`);
      continue;
    }

    const matchedProvince = matchProvinceByName(tinhRaw, provinces);
    const maTinh = matchedProvince?.maTinh ?? "";
    const tinhThanh = matchedProvince?.tenTinh ?? tinhRaw;
    const coords = getProvinceCoordinates(maTinh);

    rows.push({
      tenNguoiNhan,
      sdtNguoiNhan,
      maTinh,
      tinhThanh,
      phuongXaRaw,
      diaChiChiTiet,
      soHopGiao: parsedBoxes,
      emailNhanThiep,
      viDo: coords.viDo,
      kinhDo: coords.kinhDo,
    });
  }

  return { rows, errors };
}
