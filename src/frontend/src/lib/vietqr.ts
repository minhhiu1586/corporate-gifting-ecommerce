export interface ParsedVietQr {
  bankBin: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  amount: string | null;
  description: string | null;
}

const VIETNAM_BANK_BINS: Record<string, string> = {
  "970400": "SaigonBank",
  "970403": "Sacombank",
  "970405": "Agribank",
  "970406": "DongA Bank",
  "970407": "Techcombank",
  "970409": "Bac A Bank",
  "970412": "PVcomBank",
  "970414": "OceanBank",
  "970415": "VietinBank",
  "970416": "ACB",
  "970418": "BIDV",
  "970419": "NCB",
  "970422": "MB Bank",
  "970423": "TPBank",
  "970424": "Shinhan Bank",
  "970425": "ABBank",
  "970426": "MSB",
  "970427": "VietABank",
  "970428": "Nam A Bank",
  "970429": "SCB",
  "970430": "PGBank",
  "970431": "Eximbank",
  "970432": "VPBank",
  "970433": "VietBank",
  "970436": "Vietcombank",
  "970437": "HDBank",
  "970438": "BaoViet Bank",
  "970440": "SeABank",
  "970441": "VIB",
  "970443": "SHB",
  "970448": "OCB",
  "970449": "LPBank",
  "970452": "KienlongBank",
  "970454": "BVBank",
  "970458": "UOB",
};

function parseTlv(input: string): Record<string, string> {
  const result: Record<string, string> = {};
  let index = 0;

  while (index + 4 <= input.length) {
    const tag = input.slice(index, index + 2);
    const lenRaw = input.slice(index + 2, index + 4);
    if (!/^\d{2}$/.test(lenRaw)) {
      break;
    }
    const len = Number(lenRaw);
    const valueStart = index + 4;
    const valueEnd = valueStart + len;
    if (valueEnd > input.length) {
      break;
    }
    result[tag] = input.slice(valueStart, valueEnd);
    index = valueEnd;
  }

  return result;
}

export function parseVietQrPayload(rawQr: string | null | undefined): ParsedVietQr {
  const empty: ParsedVietQr = {
    bankBin: null,
    bankName: null,
    accountNumber: null,
    accountName: null,
    amount: null,
    description: null,
  };

  if (!rawQr) {
    return empty;
  }

  const trimmed = rawQr.trim();
  if (!trimmed.startsWith("0002")) {
    return empty;
  }

  const root = parseTlv(trimmed);
  const merchantInfo = root["38"] ? parseTlv(root["38"]) : {};
  const beneficiary = merchantInfo["01"] ? parseTlv(merchantInfo["01"]) : {};
  const additional = root["62"] ? parseTlv(root["62"]) : {};

  const bankBin = beneficiary["00"]?.trim() || null;
  const bankName = bankBin ? VIETNAM_BANK_BINS[bankBin] ?? `Ngân hàng (${bankBin})` : null;
  const accountNumber = beneficiary["01"]?.trim() || null;
  const accountName = root["59"]?.trim() || null;
  const amount = root["54"]?.trim() || null;
  const description = additional["08"]?.trim() || additional["05"]?.trim() || null;

  return {
    bankBin,
    bankName,
    accountNumber,
    accountName,
    amount,
    description,
  };
}
