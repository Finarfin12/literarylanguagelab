// Pembantu uji: pasang hook resolusi lalu muat modul aplikasi dengan path relatif repo.
import { register } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

export async function setup(repoArg: string | undefined) {
  const repo = path.resolve(repoArg ?? ".");
  register(pathToFileURL(path.join(repo, "tests/helpers/ts-loader.mjs")).href, { data: { repo } });
  const load = (f: string) => import(pathToFileURL(path.join(repo, f)).href);
  return { repo, load };
}
