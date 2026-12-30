import { describe, expect, it } from "vitest";
import { CollisionGrid, sweepGrid } from "./index";

describe("bounded continuous grid collision", () => {
  const p = (x: number, y = 0) => ({ x, y });
  const grid = new CollisionGrid();
  grid.setBlocked(2, 0);
  const occupancy = (x: number, y: number) => grid.isBlocked(x, y);

  it("detects a wall between two free endpoints in either direction", () => {
    expect(sweepGrid(p(0), p(4), { isBlocked: occupancy })).toEqual({ kind: "blocked", cell: p(2) });
    expect(sweepGrid(p(4), p(0), { isBlocked: occupancy })).toEqual({ kind: "blocked", cell: p(2) });
  });
  it("uses rounded tile boundaries on both sides of the origin", () => {
    const isBlocked = (x: number) => x === -1;
    expect(sweepGrid(p(0), p(-.5), { isBlocked })).toEqual({ kind: "clear" });
    expect(sweepGrid(p(0), p(-.50001), { isBlocked })).toEqual({ kind: "blocked", cell: p(-1) });
    expect(sweepGrid(p(1), p(1.5), { isBlocked: occupancy })).toEqual({ kind: "blocked", cell: p(2) });
  });
  it("checks orthogonal neighbours at an exact corner, not only the diagonal endpoint", () => {
    for (const side of [p(1, 0), p(0, 1)]) {
      expect(sweepGrid(p(0, 0), p(2, 2), { isBlocked: (x,y) => x === side.x && y === side.y }))
        .toEqual({ kind: "blocked", cell: side });
    }
    expect(sweepGrid(p(0, 0), p(2, 2), { isBlocked: () => false })).toEqual({ kind: "clear" });
  });
  it("does not falsely block a non-corner crossing", () => {
    expect(sweepGrid(p(0, 0), p(2, .1), { isBlocked: (_x,y) => y === 1 })).toEqual({ kind: "clear" });
  });
  it("uses fresh occupancy and supports explicit evacuation from a newly hazardous start", () => {
    const local = new CollisionGrid();
    const isBlocked = (x:number,y:number) => local.isBlocked(x,y);
    expect(sweepGrid(p(0), p(1), { isBlocked })).toEqual({ kind: "clear" });
    local.setBlocked(0,0);
    expect(sweepGrid(p(0), p(1), { isBlocked })).toEqual({ kind: "blocked", cell: p(0) });
    expect(sweepGrid(p(0), p(1), { isBlocked, allowBlockedStart:true })).toEqual({ kind: "clear" });
    local.setBlocked(1,0);
    expect(sweepGrid(p(0), p(2), { isBlocked, allowBlockedStart:true })).toEqual({ kind: "blocked", cell: p(1) });
  });
  it("bounds work before consulting occupancy and rejects invalid inputs", () => {
    let checks=0;const isBlocked=()=>{checks++;return false;};
    expect(sweepGrid(p(0), p(100), { isBlocked,maxCrossings:8 })).toEqual({ kind:"budget" });
    expect(checks).toBe(0);
    for(const value of [Infinity,NaN,2**31]) expect(()=>sweepGrid(p(0),p(value),{isBlocked})).toThrow(RangeError);
    for(const limit of [0,-1,4097,1.5]) expect(()=>sweepGrid(p(0),p(1),{isBlocked,maxCrossings:limit})).toThrow(RangeError);
    expect(sweepGrid(p(0),p(4096),{isBlocked})).toEqual({kind:"clear"});
    expect(checks).toBe(4097);
  });
  it("handles zero-length movement and map bounds", () => {
    const isBlocked=(x:number,y:number)=>x<0||x>=3||y<0||y>=3;
    expect(sweepGrid(p(1,1),p(1,1),{isBlocked})).toEqual({kind:"clear"});
    expect(sweepGrid(p(1,1),p(3,1),{isBlocked})).toEqual({kind:"blocked",cell:p(3,1)});
  });
});
