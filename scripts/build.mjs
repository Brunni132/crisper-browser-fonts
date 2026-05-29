import { copyFile, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const root = new URL('..', import.meta.url);
const distRoot = new URL('../dist/', import.meta.url);
const args = new Set(process.argv.slice(2));
const targetArg = process.argv.find((arg) => arg.startsWith('--target='));
const targets = targetArg ? [targetArg.split('=')[1]] : ['chrome', 'firefox'];
const validateOnly = args.has('--validate-only');
const shouldPackage = args.has('--package');

const extensionFiles = [
  'manifest.json',
  'html/popup.html',
  'css/main.css',
  'js/apply-fonts.js',
  'js/content-script.js',
  'js/settings.js',
  'images/icon16.png',
  'images/icon32.png',
  'images/icon48.png',
  'images/icon128.png'
];

const packageNames = {
  chrome: 'crisper-browser-fonts-chrome.zip',
  firefox: 'crisper-browser-fonts-firefox.xpi'
};

function outputDir(target) {
  return new URL(`${target}-extension/`, distRoot);
}

async function assertFile(path) {
  const result = await stat(new URL(path, root));
  if (!result.isFile()) {
    throw new Error(`${path} exists but is not a file`);
  }
}

async function readManifest() {
  return JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
}

async function validateManifest() {
  const manifest = await readManifest();
  const required = ['manifest_version', 'name', 'version'];
  for (const field of required) {
    if (!manifest[field]) throw new Error(`manifest.json is missing "${field}"`);
  }
  if (manifest.manifest_version !== 3) {
    throw new Error('manifest.json must use manifest_version 3');
  }
}

function manifestForTarget(manifest, target) {
  if (target !== 'firefox') return manifest;

  return {
    ...manifest,
    browser_specific_settings: {
      gecko: {
        id: 'crisper-browser-fonts@example.com',
        data_collection_permissions: {
          required: ['none']
        },
        strict_min_version: '142.0'
      }
    }
  };
}

async function copyExtension(target) {
  const dest = outputDir(target);
  const manifest = manifestForTarget(await readManifest(), target);

  await rm(dest, { recursive: true, force: true });
  for (const file of extensionFiles) {
    await mkdir(new URL(dirname(file), dest), { recursive: true });
    if (file === 'manifest.json') {
      await writeFile(new URL(file, dest), `${JSON.stringify(manifest, null, 2)}\n`);
    } else {
      await copyFile(new URL(file, root), new URL(file, dest));
    }
  }
}

function crc32(buffer) {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

function dosDateTime(date) {
  const year = Math.max(date.getFullYear(), 1980);
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = (year - 1980) << 9 | (date.getMonth() + 1) << 5 | date.getDate();
  return { time, day };
}

async function createZip(sourceDir, files, outputPath) {
  const chunks = [];
  const centralDirectory = [];
  let offset = 0;
  const { time, day } = dosDateTime(new Date());

  for (const file of files) {
    const name = Buffer.from(file);
    const data = await readFile(new URL(file, sourceDir));
    const crc = crc32(data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(time, 10);
    localHeader.writeUInt16LE(day, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(name.length, 26);

    chunks.push(localHeader, name, data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(time, 12);
    centralHeader.writeUInt16LE(day, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(name.length, 28);
    centralHeader.writeUInt32LE(offset, 42);
    centralDirectory.push(centralHeader, name);

    offset += localHeader.length + name.length + data.length;
  }

  const centralOffset = offset;
  const centralSize = centralDirectory.reduce((size, chunk) => size + chunk.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(centralOffset, 16);

  await mkdir(new URL('.', outputPath), { recursive: true });
  await writeFile(outputPath, Buffer.concat([...chunks, ...centralDirectory, end]));
}

for (const file of extensionFiles) {
  await assertFile(file);
}
await validateManifest();

if (!validateOnly) {
  for (const target of targets) {
    if (!packageNames[target]) throw new Error(`Unknown target "${target}"`);
    await copyExtension(target);
    if (shouldPackage) {
      await createZip(outputDir(target), extensionFiles, new URL(packageNames[target], distRoot));
    }
  }
}

if (validateOnly) {
  console.log('Extension files are valid.');
} else if (shouldPackage) {
  console.log(`Built and packaged ${targets.join(', ')}.`);
} else {
  console.log(`Built ${targets.join(', ')}.`);
}
