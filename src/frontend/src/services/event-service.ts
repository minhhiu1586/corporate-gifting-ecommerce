import { apiRequest } from "@/lib/api-client";
import type {
  DeleteResponse,
  SavedEventCreateRequest,
  SavedEventCreateResponse,
  SavedEventResponse,
} from "@/types/event";

export async function getSavedEvents(): Promise<SavedEventResponse[]> {
  const response = await apiRequest<SavedEventResponse[]>("/saved-events", {
    method: "GET",
    includeAuth: true,
  });
  return response.data;
}

export async function createSavedEvent(
  payload: SavedEventCreateRequest
): Promise<SavedEventCreateResponse> {
  const response = await apiRequest<SavedEventCreateResponse>("/saved-events", {
    method: "POST",
    body: payload,
    includeAuth: true,
  });
  return response.data;
}

export async function deleteSavedEvent(id: number): Promise<DeleteResponse> {
  const response = await apiRequest<DeleteResponse>(`/saved-events/${id}`, {
    method: "DELETE",
    includeAuth: true,
  });
  return response.data;
}