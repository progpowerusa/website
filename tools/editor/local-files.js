import {writeFileSync,renameSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
export class EditorError extends Error {
  constructor(message, status=400) { super(message); this.status=status; }
}
export const assert = (condition,message,status=400) => { if(!condition) throw new EditorError(message,status); };
export const json = value => JSON.stringify(value,null,2)+'\n';
export function atomic(path, data) {
  const temp=join(dirname(path),`.editor-${randomUUID()}.tmp`);
  try { writeFileSync(temp,data,{flag:'wx'}); renameSync(temp,path); }
  finally { rmSync(temp,{force:true}); }
}
