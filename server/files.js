// Attachment bytes on disk: FILES_DIR/<boardId>/<fileId> (capitals encoded, see diskName). Metadata lives in the
// `files` table. Ids are validated here as well as in the API, so a key can never
// escape the directory.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

// Ids are case-sensitive but Windows and macOS file systems are not, so _ABC and _abc
// would share a folder. Each capital becomes '~' + its lowercase letter ('~' never
// appears in an id), which keeps every id distinct on any file system. Lowercase ids,
// which the app generates, keep their plain name.
const diskName = id => id.replace(/[A-Z]/g, c => '~' + c.toLowerCase());

export function createFileStore(dir) {
  const pathOf = (boardId, fileId) => {
    if (!ID_RE.test(boardId) || (fileId !== undefined && !ID_RE.test(fileId))) throw new Error('invalid file id');
    return fileId === undefined ? join(dir, diskName(boardId)) : join(dir, diskName(boardId), diskName(fileId));
  };
  return {
    dir,
    async put(boardId, fileId, bytes) {
      await mkdir(pathOf(boardId), { recursive: true });
      const target = pathOf(boardId, fileId);
      const tmp = target + '.' + randomBytes(6).toString('hex') + '.tmp'; // atomic replace
      await writeFile(tmp, bytes);
      await rename(tmp, target);
    },
    async get(boardId, fileId) {
      try { return await readFile(pathOf(boardId, fileId)); }
      catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    },
    async delete(boardId, fileId) { await rm(pathOf(boardId, fileId), { force: true }); },
    async deleteBoard(boardId) { await rm(pathOf(boardId), { recursive: true, force: true }); },
  };
}
