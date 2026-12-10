/* Copyright © 2026 Zenin Easa Panthakkalakath */

// Signs the built .kja in out/ under the konjugate.poseVisualizer namespace prefix (reserved in
// Konjugate core's registry/ -- see that repo's docs/registry.md). The private keys never live
// in this repo; they're read here from environment variables so they can come from CI secrets
// (see .github/workflows/release.yml) or local, gitignored files for a manual release build.
//
// Usage: POSEVISUALIZER_SIGNING_ECDSA_P521_KEY="$(cat ecdsa-p521.private.pem)" \
//        POSEVISUALIZER_SIGNING_ML_DSA_87_KEY="$(cat ml-dsa-87.private.pem)" node scripts/signPackage.mjs
// (the two keys core's scripts/generateSigningKeys.mjs makes; a package is signed with both, post-quantum).

import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { konjugateModule, repoRoot } from './konjugatePaths.mjs';

const { signPackageArchive } = await import(pathToFileURL(konjugateModule('src/packageArchive.mjs')));

const privateKeys = [process.env.POSEVISUALIZER_SIGNING_ECDSA_P521_KEY, process.env.POSEVISUALIZER_SIGNING_ML_DSA_87_KEY];
if (!privateKeys.every(Boolean)) throw new Error('POSEVISUALIZER_SIGNING_ECDSA_P521_KEY and POSEVISUALIZER_SIGNING_ML_DSA_87_KEY must both be set: a package is signed with both. See docs/registry.md in the Konjugate core repository for how the keys are made and registered.');

const outputDirectory = join(repoRoot, 'out');
const targets = (await readdir(outputDirectory)).filter((name) => name.endsWith('.kja'));
if (targets.length === 0) throw new Error(`No .kja files found in ${outputDirectory} -- run the build first.`);

for (const name of targets) {
    const path = join(outputDirectory, name);
    const signed = signPackageArchive(await readFile(path), { privateKeys, prefix: 'konjugate.poseVisualizer' });
    await writeFile(path, signed);
    console.log(`Signed ${name}`);
}
