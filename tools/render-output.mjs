import {createHash} from 'node:crypto';
import {hostname} from 'node:os';
import {dirname, join} from 'node:path';
import {lstat, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, rmdir, stat, unlink, writeFile} from 'node:fs/promises';

async function existing(path, inspect = lstat) {
  try { return await inspect(path, {bigint:true}); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

export async function protectInputs(paths) {
  const inputs = await Promise.all(paths.map(async path => ({
    path:await realpath(path), file:await stat(path, {bigint:true})
  })));
  return async target => {
    if (!inputs.length) return;
    const output = await existing(target, stat);
    if (!output) return;
    const resolved = await realpath(target);
    const input = inputs.find(({path, file}) => path === resolved ||
      (file.ino !== 0n && file.dev === output.dev && file.ino === output.ino));
    if (input) throw Error('Choose a different output to preserve the input file: ' + input.path);
  };
}

export async function writeAtomic(path, contents, checkOutput) {
  const dir = dirname(path);
  await mkdir(dir, {recursive:true});
  const temp = await mkdtemp(join(dir, '.vfx-'));
  try {
    const file = join(temp, 'output');
    await writeFile(file, contents);
    await checkOutput(path);
    await rename(file, path);
  } finally { await rm(temp, {recursive:true, force:true}); }
}

// Register before checking other writers. Two simultaneous contenders can both
// report busy, but neither can start recovery while another is publishing.
const host = createHash('sha256').update(process.platform + ':' + hostname()).digest('hex').slice(0,16);
const writerName = /^\.vfx-publish-([a-f0-9]{16})-(\d+)-[A-Za-z0-9]{6}(\.abandoned)?$/;
function isAlive(pid) {
  try { process.kill(pid, 0); return true; }
  catch (error) {
    if (error.code === 'ESRCH') return false;
    if (error.code === 'EPERM') return true;
    throw error;
  }
}

async function outputTree(root) {
  const files = [], directories = [];
  async function visit(relative) {
    for (const entry of await readdir(join(root, relative), {withFileTypes:true})) {
      const name = join(relative, entry.name);
      if (entry.isDirectory()) {
        directories.push(name);
        await visit(name);
      } else if (entry.isFile()) files.push(name);
      else throw Error('Expected a regular export file: ' + name);
    }
  }
  await visit('');
  return {files, directories};
}

// Check parents on recovery too: a directory may have changed since the crash.
async function outputPath(out, name) {
  const parts = name.split(/[\\/]/);
  if (parts.some(part => !part || part === '.' || part === '..' || part.includes(':')) ||
      parts[0].startsWith('.vfx-')) throw Error('Invalid export path: ' + name);
  let path = out;
  for (const part of parts.slice(0,-1)) {
    path = join(path, part);
    const info = await existing(path);
    if (info && !info.isDirectory()) throw Error('Expected an output directory: ' + path);
  }
  return join(out, name);
}

async function rollback(out, work, checkOutput) {
  const journal = join(work, 'plan.json');
  if (!await existing(journal)) return;
  const {files, directories} = JSON.parse(await readFile(journal, 'utf8'));
  for (const {name, replace} of files) {
    const target = await outputPath(out, name);
    const backup = join(work, 'backup', name);
    if (replace && !await existing(backup)) continue; // untouched or already restored
    if (!replace && (await existing(join(work,'stage',name)) || !await existing(target))) continue;
    await checkOutput(target);
    if (replace) await rename(backup, target);
    else await unlink(target);
  }
  for (const name of directories.toReversed()) {
    const path = await outputPath(out, name);
    try { await rmdir(path); }
    catch (error) { if (!['ENOENT','ENOTEMPTY','EEXIST'].includes(error.code)) throw error; }
  }
  await unlink(journal);
}

async function recoverWriters(out, work, checkOutput) {
  const abandoned = [];
  for (const entry of await readdir(out, {withFileTypes:true})) {
    const owner = writerName.exec(entry.name);
    const path = join(out, entry.name);
    if (!entry.isDirectory() || !owner || path === work) continue;
    if (!owner[3] && (owner[1] !== host || isAlive(Number(owner[2])))) {
      throw Error('Another export is publishing to ' + out + ' (' + entry.name + ')');
    }
    abandoned.push(path);
  }
  for (const path of abandoned) {
    await rollback(out, path, checkOutput);
    await rm(path, {recursive:true});
  }
}

// Older interrupted exports stored only the displaced originals. Restore the
// recognized backups on a retry of that bundle; leave unrelated paths alone.
async function recoverLegacy(out, names, checkOutput) {
  const legacy = join(out, '.vfx-publish');
  const info = await existing(legacy);
  if (!info) return;
  if (!info.isDirectory()) throw Error('Expected a backup directory: ' + legacy);
  const {files} = await outputTree(legacy);
  for (const name of files) {
    if (!names.includes(name)) throw Error('Unrecognized recovery file retained at ' + join(legacy,name));
    await checkOutput(await outputPath(out, name));
  }
  for (const name of files) await rename(join(legacy,name), join(out,name));
  await rm(legacy, {recursive:true});
}

async function publishExisting(out, render, checkOutput, prepared) {
  const work = await mkdtemp(join(out, '.vfx-publish-' + host + '-' + process.pid + '-'));
  const stage = join(work, 'stage'), journal = join(work, 'plan.json');
  let keepRecovery = false;
  try {
    await recoverWriters(out, work, checkOutput);
    let report;
    if (prepared) {
      await rename(prepared.stage, stage);
      report = prepared.report;
    } else {
      await mkdir(stage);
      report = await render(stage);
    }
    const tree = await outputTree(stage);
    await recoverLegacy(out, tree.files, checkOutput);
    const plan = {files:[], directories:[]};
    for (const name of tree.directories) {
      const target = await outputPath(out, name);
      const old = await existing(target);
      if (!old) plan.directories.push(name);
      else if (!old.isDirectory()) throw Error('Expected an output directory: ' + target);
    }
    for (const name of tree.files) {
      const target = await outputPath(out, name);
      await checkOutput(target);
      const old = await existing(target);
      if (old && !old.isFile()) throw Error('Expected a regular output file: ' + target);
      plan.files.push({name, replace:!!old});
    }
    await writeFile(journal + '.tmp', JSON.stringify(plan));
    await rename(journal + '.tmp', journal);
    let stopped = false;
    const stop = () => { stopped = true; };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    try {
      for (const name of plan.directories) await mkdir(join(out,name));
      for (const {name, replace} of plan.files) {
        if (stopped) throw Error('Export interrupted');
        const target = join(out,name);
        if (replace) {
          const backup = join(work,'backup',name);
          await mkdir(dirname(backup), {recursive:true});
          await rename(target, backup);
        }
        await rename(join(stage,name), target);
      }
      if (stopped) throw Error('Export interrupted');
      await unlink(journal); // commit before discarding any backups
      return report;
    } catch (error) {
      try { await rollback(out, work, checkOutput); }
      catch (failure) {
        keepRecovery = true;
        const abandoned = work + '.abandoned';
        await rename(work, abandoned);
        throw Error(error.message + '. Recovery files retained at ' + abandoned + ': ' + failure.message);
      }
      throw error;
    } finally {
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
    }
  } finally {
    if (!keepRecovery) await rm(work, {recursive:true, force:true});
  }
}

export async function writeBundle(out, render, checkOutput) {
  if (await existing(out)) return publishExisting(out, render, checkOutput);
  const parent = dirname(out);
  await mkdir(parent, {recursive:true});
  const stage = await mkdtemp(join(parent, '.vfx-'));
  try {
    const report = await render(stage);
    try { await rename(stage, out); }
    catch (error) {
      if (!['EEXIST','ENOTEMPTY','EPERM'].includes(error.code) || !(await existing(out))?.isDirectory()) throw error;
      return await publishExisting(out, render, checkOutput, {stage, report});
    }
    return report;
  } finally { await rm(stage, {recursive:true, force:true}); }
}
