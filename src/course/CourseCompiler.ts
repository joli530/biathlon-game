import * as THREE from 'three';
import type { CourseDefinition } from '../config/courseSchema';
import { ArcLengthTable, type RouteFrame } from './ArcLengthTable';

export type RouteSegmentKind = 'ski-loop' | 'range-entry' | 'range-exit' | 'finish';

export interface CompiledSegment {
  id: string;
  kind: RouteSegmentKind;
  table: ArcLengthTable;
  widthMeters: number;
}

export interface CompiledCourse {
  definition: CourseDefinition;
  segments: CompiledSegment[];
  skiLoop: CompiledSegment;
  rangeEntry: CompiledSegment;
  rangeExit: CompiledSegment;
  finish: CompiledSegment;
  terrainHeight: (x: number, z: number) => number;
  worldPosition: (segmentId: string, distanceMeters: number, lateralOffsetMeters: number) => RouteFrame;
}

function pointsFrom(controlPoints: number[][]): THREE.Vector3[] {
  return controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
}

function sampleCurve(curve: THREE.Curve<THREE.Vector3>, samples: number): THREE.Vector3[] {
  return curve.getSpacedPoints(Math.max(2, samples));
}

function createTerrainHeight(seed: number, base: number, relief: number) {
  return (x: number, z: number) => {
    const wave = Math.sin((x + seed * 0.01) * 0.035) * 0.35 +
      Math.cos((z - seed * 0.013) * 0.028) * 0.28;
    const hill = Math.sin((x + z) * 0.018) * 0.37;
    return base + (wave + hill) * relief * 0.18;
  };
}

export function compileCourse(definition: CourseDefinition): CompiledCourse {
  const loopPoints = pointsFrom(definition.skiLoop.controlPoints as number[][]);
  const fullCurve = new THREE.CatmullRomCurve3(loopPoints, definition.skiLoop.closed, 'centripetal');
  const fullLength = fullCurve.getLength();
  const startT = THREE.MathUtils.clamp(definition.stadium.lapStartFraction, 0, 1);
  const endT = THREE.MathUtils.clamp(definition.stadium.lapEndFraction, 0, 1);
  const count = Math.max(20, Math.ceil(fullLength * (endT - startT) / definition.skiLoop.sampleSpacingMeters));
  const loopPointsForward = Array.from({ length: count + 1 }, (_, i) => {
    const t = startT + (endT - startT) * (i / count);
    return fullCurve.getPointAt(t);
  });

  const terrainHeight = createTerrainHeight(definition.seed, definition.terrain.baseHeightMeters, definition.terrain.reliefMeters);
  loopPointsForward.forEach((point) => { point.y += terrainHeight(point.x, point.z); });

  const skiLoop: CompiledSegment = {
    id: 'ski-loop',
    kind: 'ski-loop',
    table: new ArcLengthTable(loopPointsForward),
    widthMeters: definition.skiLoop.widthMeters,
  };

  const entryCurve = new THREE.CatmullRomCurve3(pointsFrom(definition.stadium.rangeEntryControlPoints as number[][]), false, 'centripetal');
  const exitCurve = new THREE.CatmullRomCurve3(pointsFrom(definition.stadium.rangeExitControlPoints as number[][]), false, 'centripetal');
  const finishCurve = new THREE.CatmullRomCurve3(pointsFrom(definition.stadium.finishControlPoints as number[][]), false, 'centripetal');

  const rangeEntry: CompiledSegment = {
    id: 'range-entry', kind: 'range-entry',
    table: new ArcLengthTable(sampleCurve(entryCurve, 24)), widthMeters: definition.skiLoop.widthMeters,
  };
  const rangeExit: CompiledSegment = {
    id: 'range-exit', kind: 'range-exit',
    table: new ArcLengthTable(sampleCurve(exitCurve, 24)), widthMeters: definition.skiLoop.widthMeters,
  };
  const finish: CompiledSegment = {
    id: 'finish', kind: 'finish',
    table: new ArcLengthTable(sampleCurve(finishCurve, 24)), widthMeters: definition.skiLoop.widthMeters,
  };

  const segments = [skiLoop, rangeEntry, rangeExit, finish];
  const worldPosition = (segmentId: string, distanceMeters: number, lateralOffsetMeters: number): RouteFrame => {
    const segment = segments.find((candidate) => candidate.id === segmentId) ?? skiLoop;
    const frame = segment.table.at(distanceMeters);
    const offset = THREE.MathUtils.clamp(lateralOffsetMeters, -segment.widthMeters / 2, segment.widthMeters / 2);
    frame.position.add(frame.normal.multiplyScalar(offset));
    frame.position.y = terrainHeight(frame.position.x, frame.position.z) + 0.15;
    return frame;
  };

  return { definition, segments, skiLoop, rangeEntry, rangeExit, finish, terrainHeight, worldPosition };
}
