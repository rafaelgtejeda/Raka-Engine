import {describe,it,expect} from "vitest";
import {intersectsSlopedDeck, type SlopedDeck} from "./sloped-deck";
const deck:SlopedDeck={a:{x:0,y:-10,z:6},b:{x:0,y:10,z:6},width:4,thickness:1};
const body={length:4,width:2,height:2};
const heading={x:1,y:0};
const point=(x:number,y=0,z=0)=>({x,y,z});
describe("continuous metric sloped deck",()=>{
  it("sweeps past an overhead deck without collision when there is clearance",()=>{
    expect(intersectsSlopedDeck(point(-20),point(20),heading,body,deck)).toBe(false);
    expect(intersectsSlopedDeck(point(-20),point(20),heading,{...body,height:5},deck)).toBe(false);
    expect(intersectsSlopedDeck(point(-20),point(20),heading,{...body,height:5.01},deck)).toBe(true);
    expect(intersectsSlopedDeck(point(-20,0,6),point(20,0,6),heading,body,deck)).toBe(false);
  });
  it("detects partial footprint before the centre enters the deck",()=>{
    expect(intersectsSlopedDeck(point(-3),point(-3),heading,{...body,height:6},deck)).toBe(true);
    expect(intersectsSlopedDeck(point(-5),point(-5),heading,{...body,height:6},deck)).toBe(false);
  });
  it("uses deck grade and vertical movement throughout the sweep",()=>{
    const slope={...deck,a:{...deck.a,z:3},b:{...deck.b,z:8}};
    expect(intersectsSlopedDeck(point(-20,-7),point(20,-7),heading,{...body,height:3},slope)).toBe(true);
    expect(intersectsSlopedDeck(point(-20,7),point(20,7),heading,{...body,height:3},slope)).toBe(false);
    expect(intersectsSlopedDeck(point(-20,0,0),point(20,0,7),heading,body,deck)).toBe(true);
  });
  it("rejects malformed dimensions and degenerate deck",()=>{
    expect(()=>intersectsSlopedDeck(point(0),point(1),heading,{...body,width:NaN},deck)).toThrow();
    expect(()=>intersectsSlopedDeck(point(0),point(1),heading,body,{...deck,b:deck.a})).toThrow();
  });
});
