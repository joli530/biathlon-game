import * as THREE from 'three';

export interface RouteFrame {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  normal: THREE.Vector3;
  slope: number;
  curvature: number;
}

export class ArcLengthTable {
  readonly distances: number[] = [0];
  readonly points: THREE.Vector3[];

  constructor(points: THREE.Vector3[]) {
    this.points = points.map((point) => point.clone());
    for (let i = 1; i < this.points.length; i++) {
      this.distances.push(this.distances[i - 1] + this.points[i - 1].distanceTo(this.points[i]));
    }
  }

  get length(): number {
    return this.distances[this.distances.length - 1];
  }

  locate(distanceMeters: number): { index: number; fraction: number } {
    const distance = THREE.MathUtils.clamp(distanceMeters, 0, this.length);
    let low = 0;
    let high = this.distances.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (this.distances[mid] > distance) high = mid - 1;
      else low = mid;
    }
    const start = low;
    const end = Math.min(start + 1, this.points.length - 1);
    const span = this.distances[end] - this.distances[start];
    const fraction = span > 0 ? (distance - this.distances[start]) / span : 0;
    return { index: start, fraction };
  }

  at(distanceMeters: number): RouteFrame {
    const { index, fraction } = this.locate(distanceMeters);
    const next = Math.min(index + 1, this.points.length - 1);
    const position = this.points[index].lerp(this.points[next], fraction);
    const tangent = this.points[next].clone().sub(this.points[index]).normalize();
    const previous = this.points[Math.max(0, index - 1)];
    const ahead = this.points[Math.min(this.points.length - 1, next + 1)];
    const first = ahead.clone().sub(previous).normalize();
    const normal = new THREE.Vector3(-first.z, 0, first.x).normalize();
    const slope = tangent.y;
    const curvature = Math.min(1, previous.distanceTo(ahead) > 0 ? 1 / Math.max(5, previous.distanceTo(ahead)) : 0);
    return { position, tangent, normal, slope, curvature };
  }
}
