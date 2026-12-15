import { buildRoads } from './roads.js';
import { buildBlocks } from './blocks.js';
import { buildRoadSignBoard, updateTrafficLights } from './streetFurniture.js';
import { buildStreetTrees } from './trees.js';
import { buildPedestrianOverpass } from './overpass.js';
import { buildArchitecture, updateArchitectureAnimations } from './architecture.js';

export function buildWorld() {
    buildRoads();
    buildRoadSignBoard();
    buildBlocks();
    buildStreetTrees();
    buildPedestrianOverpass();
    buildArchitecture();
}

export function updateWorldAnimations(elapsed, delta) {
    updateTrafficLights(elapsed);
    updateArchitectureAnimations(elapsed, delta);
}
