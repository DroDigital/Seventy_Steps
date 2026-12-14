import { PassThrough, Writable } from 'node:stream';
import { extract as extractArchive } from 'node-tar';

// The SDL 2.32.8 archives include chained linker aliases. Point those known
// aliases at the library itself so tar can keep enforcing symlink containment.
const libraryLinks = new Map([
  ['libSDL2.dylib', ['libSDL2-2.0.dylib', 'libSDL2-2.0.0.dylib']],
  ['libSDL2.so', ['libSDL2-2.0.so', 'libSDL2-2.0.so.0.3200.8']],
  ['libSDL2-2.0.so', ['libSDL2-2.0.so.0', 'libSDL2-2.0.so.0.3200.8']],
]);

function flattenLibraryLink(entry) {
  if (entry.type !== 'SymbolicLink') return;
  const link = libraryLinks.get(entry.path.replace(/^(\.\/)?(lib\/)?/, ''));
  if (link && entry.linkpath === link[0]) entry.linkpath = link[1];
}

// SDL2's installer pipes its download into extract() and waits for 'finish'.
// Tar 8 accepts the input stream directly and resolves when extraction is complete.
export function extract({ C: cwd }) {
  const input = new PassThrough();
  const extracted = extractArchive({ cwd, input, onEntry: flattenLibraryLink });
  const output = new Writable({
    write(chunk, encoding, done) {
      input.write(chunk, encoding, done);
    },
    final(done) {
      input.end();
      extracted.then(() => done(), done);
    },
    destroy(error, done) {
      input.destroy();
      done(error);
    },
  });
  extracted.catch((error) => output.destroy(error));
  return output;
}
