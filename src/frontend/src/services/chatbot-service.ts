import { apiRequest } from "@/lib/api-client";
import type { ChatAnswer, ChatQuestion } from "@/types/chatbot";

export async function askChatbot(payload: ChatQuestion): Promise<ChatAnswer> {
  const requestBody: ChatQuestion = {
    cauHoi: payload.cauHoi.trim(),
  };

  if (
    typeof payload.maPhien === "string" &&
    payload.maPhien.trim().length > 0
  ) {
    requestBody.maPhien = payload.maPhien.trim();
  }

  const response = await apiRequest<ChatAnswer>("/chatbot", {
    method: "POST",
    body: requestBody,
    optionalAuth: true,
  });

  return response.data;
}

export const chatbotService = {
  askChatbot,
};