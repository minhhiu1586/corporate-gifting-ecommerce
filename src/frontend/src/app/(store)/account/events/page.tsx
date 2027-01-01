import type { Metadata } from "next";
import { SavedEventsView } from "@/components/events/SavedEventsView";

export const metadata: Metadata = {
  title: "Lịch nhắc sự kiện | Quà Tặng Việt",
  description:
    "Lưu và quản lý lịch nhắc tặng quà cho đối tác, khách hàng và các dịp lễ quan trọng tại Quà Tặng Việt.",
};

export default function SavedEventsPage() {
  return <SavedEventsView />;
}