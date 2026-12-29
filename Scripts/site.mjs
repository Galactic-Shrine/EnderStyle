import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const commands={build:[resolve(root,'Site/build.py')],check:[resolve(root,'Site/build.py'),'--check'],serve:[resolve(root,'Site/serve.py'),process.argv[3]||'8000']};
const args=commands[process.argv[2]];if(!args)throw Error('Use build, check or serve');
const result=spawnSync(process.env.ENDERSTYLE_PYTHON||(process.platform==='win32'?'python':'python3'),args,{cwd:root,stdio:'inherit'});
if(result.error)throw result.error;process.exitCode=result.status??1;
