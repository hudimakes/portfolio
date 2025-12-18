import { Vector3 } from "three";

const DEG_TO_RAD = Math.PI / 180;

export function latLonToVector3(lat: number, lon: number, radius = 1) {
  const latRad = lat * DEG_TO_RAD;
  const lonRad = lon * DEG_TO_RAD;

  const cosLat = Math.cos(latRad);

  return new Vector3(
    radius * cosLat * Math.sin(lonRad),
    radius * Math.sin(latRad),
    radius * cosLat * Math.cos(lonRad)
  );
}
