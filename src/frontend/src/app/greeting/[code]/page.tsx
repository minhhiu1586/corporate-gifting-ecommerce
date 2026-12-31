import type { Metadata } from "next";
import Link from "next/link";
import { Gift, ShieldAlert } from "lucide-react";
import { GreetingViewer } from "@/components/greeting/GreetingViewer";
import { buttonVariants } from "@/components/ui/button";
import { getGreetingByCodeServer } from "@/services/design-service";

interface GreetingPageProps {
  params: Promise<{
    code: string;
  }>;
}

export async function generateMetadata({
  params,
}: GreetingPageProps): Promise<Metadata> {
  const { code } = await params;
  const decodedCode = decodeURIComponent(code);
  const greeting = await getGreetingByCodeServer(decodedCode);

  const recipient = greeting?.tenNguoiNhan?.trim();
  const sender = greeting?.tenNguoiGui?.trim();

  let title = "Thiệp chúc mừng | Quà Tặng Việt";
  if (greeting?.daKichHoat) {
    if (recipient && sender) {
      title = `Thiệp chúc mừng gửi ${recipient} từ ${sender} | Quà Tặng Việt`;
    } else if (recipient) {
      title = `Thiệp chúc mừng gửi ${recipient} | Quà Tặng Việt`;
    } else if (sender) {
      title = `Thiệp chúc mừng từ ${sender} | Quà Tặng Việt`;
    }
  }

  return {
    title,
    description: "Thiệp chúc mừng điện tử cá nhân hóa từ Quà Tặng Việt.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function GreetingPage({ params }: GreetingPageProps) {
  const { code } = await params;
  const decodedCode = decodeURIComponent(code);
  const greeting = await getGreetingByCodeServer(decodedCode);

  const isReady = greeting !== null && greeting.daKichHoat === true;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-amber-50/70 via-background to-amber-50/40 px-4 py-10 dark:from-amber-950/20 dark:via-background dark:to-background">
      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center py-4">
        {isReady ? (
          <GreetingViewer greeting={greeting} code={decodedCode} />
        ) : (
          <div className="mx-auto w-full max-w-lg rounded-3xl border border-border bg-card/95 p-7 text-center shadow-xl sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-7 w-7" />
            </div>

            <h1 className="mt-5 text-xl font-bold text-foreground sm:text-2xl">
              Thiệp chúc mừng chưa sẵn sàng
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Mã thiệp QR này có thể không hợp lệ, đơn hàng quà tặng chưa hoàn
              tất thanh toán hoặc đã bị hủy. Vui lòng thử quét lại sau khi đơn
              hàng được xác nhận.
            </p>

            <div className="mt-6">
              <Link
                href="/"
                className={buttonVariants({ variant: "default", size: "default" })}
              >
                Về trang chủ Quà Tặng Việt
              </Link>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-8 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <Gift className="h-3.5 w-3.5 text-primary" />
          <span>Quà Tặng Việt — Trải nghiệm thiệp chúc mừng QR</span>
        </Link>
      </footer>
    </div>
  );
}