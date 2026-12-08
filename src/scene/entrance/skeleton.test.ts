import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { sauropod, tyrannosaurus } from "./skeleton";

describe("the entrance hall's skeletons (§3.3)", () => {
  it.each([
    ["Tyrannosaurus", tyrannosaurus, 11, 13, 3.5, 5],
    ["Diplodocus", sauropod, 19, 23, 5.5, 7.5],
  ])("builds %s at life size, standing on the ground", (_, make, minLen, maxLen, minH, maxH) => {
    const g = make();
    const box = g.boundingBox!;
    const size = box.getSize(new Vector3());
    expect(size.x).toBeGreaterThan(minLen);
    expect(size.x).toBeLessThan(maxLen);
    expect(box.max.y).toBeGreaterThan(minH);
    expect(box.max.y).toBeLessThan(maxH);
    expect(box.min.y).toBeGreaterThan(-0.05); // nothing sinks into the plinth
    expect(box.min.y).toBeLessThan(0.15); // and the feet reach it
    // one merged mesh, of a sensible size, with no broken vertices
    const pos = g.attributes.position;
    expect(pos.count).toBeGreaterThan(5000);
    expect(pos.count).toBeLessThan(400000);
    for (let i = 0; i < pos.count; i++) expect(Number.isFinite(pos.getY(i))).toBe(true);
    g.dispose();
  });
});
