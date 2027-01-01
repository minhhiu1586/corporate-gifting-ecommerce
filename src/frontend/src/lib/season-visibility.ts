type Occasion = { dipLe?: string | null };
type Campaign = Occasion & { maChienDich?: number | null; khoaGiaoDien?: string };

export function featuredOccasion(campaign?: Campaign | null) {
  if (!campaign?.maChienDich) return "default";
  const key = campaign.khoaGiaoDien;
  return (key && key !== "default" ? key : campaign.dipLe?.trim()) || "default";
}
