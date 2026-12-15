export const solidObstacles = [];
export const walkableSurfaces = [];

export const trafficLights = [];
export const streetLampBulbs = [];
export const streetLampGlows = [];
export const treePlacements = [];
export const buildingGlassMaterials = [];
export const rooftopFans = [];
export const aviationBeacons = [];
export const vehicleHeadlights = [];
export const vehicleTaillights = [];

export function registerSolidBox(minX, maxX, minZ, maxZ, bottomY = 0, topY = 200) {
    solidObstacles.push({ minX, maxX, minZ, maxZ, bottomY, topY });
}

export function registerWalkableSurface(minX, maxX, minZ, maxZ, topY) {
    walkableSurfaces.push({ minX, maxX, minZ, maxZ, topY });
}
