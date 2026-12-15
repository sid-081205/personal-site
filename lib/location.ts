import { site } from "@/site.config";

export function placeOn(date: Date) {
  const day = date.toLocaleDateString("en-CA");
  let place = site.location;
  for (const { from, place: p } of site.locationSchedule) if (day >= from) place = p;
  return place;
}
