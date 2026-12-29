/**
 * What Father Iwanicki is building before the church with no roof (2026-12-29; docs/those_who_wait/iwanicki.md, world/monuments/wakingTown.ts): the length of low wall he
 * kneels at, with the string it is to reach tonight, and the bricks the parish has paid for. The wall is drawn by the very forms he works to (personActs/brickwork.ts), so
 * that what he lays comes to lie on it. Render only.
 */

import type * as THREE from 'three';
import { GRAIN, stackForm, stringForm, WALL, WALL_MIDDLE, wallForm } from '../personActs/brickwork';
import { build, type ShapeFn } from './kit';

const LOOK = { low: 0.72, reach: 0.4, metres: GRAIN };
const laid = (geo: THREE.BufferGeometry): THREE.BufferGeometry => geo.translate(-WALL_MIDDLE, 0, -WALL.z);

const newWall: ShapeFn = () => build({ lime: [laid(wallForm())], cloth: [laid(stringForm())] }, [], LOOK);
const brickStack: ShapeFn = () => build({ lime: [stackForm()] }, [], LOOK);

export const SHAPES: Readonly<Record<string, ShapeFn>> = { sc_new_wall: newWall, sc_brick_stack: brickStack };
