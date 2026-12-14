import { lstat, readlink, readdir, realpath, symlink, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';

export async function flattenSdlLinks(dir) {
  const root = await realpath(dir);
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isSymbolicLink()) continue;
    const file = join(root, entry.name);
    const target = await realpath(file);
    const within = relative(root, target);
    if (!within || within === '..' || within.startsWith(`..${sep}`) || isAbsolute(within) || !(await lstat(target)).isFile()) {
      throw new Error(`SDL link does not point to a file inside ${root}: ${file}`);
    }
    const direct = relative(dirname(file), target);
    if (await readlink(file) !== direct) {
      await unlink(file);
      await symlink(direct, file);
    }
  }
}
