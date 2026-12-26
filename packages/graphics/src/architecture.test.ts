import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import ts from "typescript";

describe("graphics architecture",()=>{
 for(const file of ["index.ts","skeletal-sprite.ts"]){
  it(file+" uses public cross-package imports",()=>{
   const source=ts.createSourceFile(file,readFileSync(new URL(file,import.meta.url),"utf8"),ts.ScriptTarget.Latest,true);
   for(const statement of source.statements){
    if((ts.isImportDeclaration(statement)||ts.isExportDeclaration(statement))&&statement.moduleSpecifier&&ts.isStringLiteral(statement.moduleSpecifier)){
     expect(statement.moduleSpecifier.text).not.toMatch(/^\.\.\/\.\.\//);
    }
   }
  });
 }
});
