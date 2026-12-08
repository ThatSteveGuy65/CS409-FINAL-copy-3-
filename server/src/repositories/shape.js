/** Converts a DB review row (optionally joined with profiles) to the API shape. */
export function toApiReview(row) {
  return {
    id: row.id,
    locationId: row.location_id,
    userId: row.user_id,
    username: row.profiles?.username ?? row.username ?? 'anonymous',
    rating: row.rating,
    noise: row.noise,
    outlets: row.outlets,
    wifi: row.wifi,
    seating: row.seating,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.locations ? { locationName: row.locations.name } : {}),
  };
}
