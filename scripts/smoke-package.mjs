/**
 * Smoke-tests the package the way integrators get it: from the tarball `npm publish` would upload.
 *
 * It installs that tarball in a throwaway project, then checks each documented way of using it:
 * - `require()` from CommonJS, which loads `cjs/main.js`;
 * - `import` from Node, which loads the same file through Node's CommonJS interop;
 * - a bundler, which follows the `module` field to `es/main.js` and must resolve its dependencies;
 * - the types, compiled by `tsc` from a CommonJS project and from a bundler project;
 * - the files jsDelivr serves, with the `<script>` bundle loaded by `scripts/smoke-umd.cjs`;
 * - the `/api` entry point: `require()`, `import`, its types without the DOM lib, and a real request sent
 *   under plain Node by `scripts/smoke-api-node.mjs`.
 *
 * Usage: npm run smoke:package   (requires `npm run build` first, and network access for npm install)
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

// The files the documentation and the jsDelivr purge list in RELEASE.md point to. Renaming any of them
// breaks integrators silently.
const publishedFiles = [
  'cjs/main.js',
  'es/main.js',
  'es/main.d.ts',
  'umd/identity-core.js',
  'umd/identity-core.min.js',
  'cjs/api.js',
  'es/api.js',
  'es/api.d.ts'
]

const run = (command, args, cwd) => execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe' })
const step = (name, check) => {
  check()
  console.log(`✓ ${name}`)
}

const work = mkdtempSync(join(tmpdir(), 'identity-core-package-'))
try {
  const [{ filename, files }] = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', work], root))

  step('the tarball contains every documented file', () => {
    const paths = files.map((file) => file.path)
    const missing = publishedFiles.filter((file) => !paths.includes(file))
    if (missing.length > 0) throw new Error(`missing from the tarball: ${missing.join(', ')}`)
  })

  const project = join(work, 'project')
  run('mkdir', [project])
  writeFileSync(join(project, 'package.json'), JSON.stringify({ name: 'consumer', private: true }))
  run('npm', ['install', '--silent', '--no-audit', '--no-fund', join(work, filename)], project)
  const installed = join(project, 'node_modules', pkg.name)

  step('require() from CommonJS', () => {
    writeFileSync(
      join(project, 'require.cjs'),
      `if (typeof require('${pkg.name}').createClient !== 'function') process.exit(1)`
    )
    run('node', ['require.cjs'], project)
  })

  step('import from Node', () => {
    writeFileSync(
      join(project, 'import.mjs'),
      `import { createClient } from '${pkg.name}'\nif (typeof createClient !== 'function') process.exit(1)`
    )
    run('node', ['import.mjs'], project)
  })

  step('require() of the api entry point', () => {
    writeFileSync(
      join(project, 'require-api.cjs'),
      `if (typeof require('${pkg.name}/api').createApiClient !== 'function') process.exit(1)`
    )
    run('node', ['require-api.cjs'], project)
  })

  step('a real request from the api entry point under Node', () => {
    writeFileSync(join(project, 'api-node.mjs'), readFileSync(join(root, 'scripts', 'smoke-api-node.mjs')))
    run('node', ['api-node.mjs'], project)
  })

  step('a bundler resolves the ES bundle and its dependencies', () => {
    writeFileSync(join(project, 'app.mjs'), `import { createClient } from '${pkg.name}'\nconsole.log(createClient)`)
    const rollup = join(root, 'node_modules', '.bin', 'rollup')
    const nodeResolve = join(root, 'node_modules', '@rollup', 'plugin-node-resolve', 'dist', 'es', 'index.js')
    const commonjs = join(root, 'node_modules', '@rollup', 'plugin-commonjs', 'dist', 'es', 'index.js')
    writeFileSync(
      join(project, 'rollup.config.mjs'),
      [
        `import nodeResolve from '${nodeResolve}'`,
        `import commonjs from '${commonjs}'`,
        `const onwarn = (warning) => { throw new Error(warning.message) }`,
        `export default { input: 'app.mjs', output: { file: 'bundle.js', format: 'es' }, onwarn, plugins: [nodeResolve({ browser: true }), commonjs()] }`
      ].join('\n')
    )
    run(rollup, ['-c', '--silent'], project)
    const bundle = readFileSync(join(project, 'bundle.js'), 'utf8')
    if (!bundle.includes('function createClient')) throw new Error('the bundle does not contain createClient')
  })

  const tsc = join(root, 'node_modules', '.bin', 'tsc')
  const typecheck = (name, compilerOptions) =>
    step(`types compile ${name}`, () => {
      writeFileSync(
        join(project, 'types.ts'),
        `import { createClient, type AuthResult } from '${pkg.name}'\nexport const client = createClient({ domain: 'example.com', clientId: 'id' })\nexport type Payload = AuthResult['idTokenPayload']\n`
      )
      const options = { strict: true, noEmit: true, skipLibCheck: false, lib: ['ES2020', 'DOM'], ...compilerOptions }
      writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({ compilerOptions: options, files: ['types.ts'] }))
      run(tsc, ['-p', 'tsconfig.json'], project)
    })
  typecheck('from a CommonJS project (node16)', { module: 'node16', moduleResolution: 'node16' })
  typecheck('from a bundler project', { module: 'ESNext', moduleResolution: 'bundler' })
  typecheck('with the legacy node resolution', { module: 'CommonJS', moduleResolution: 'node10' })

  // The api entry point is meant for servers: its types must compile without the DOM lib.
  const typecheckApi = (name, compilerOptions) =>
    step(`api types compile without the DOM lib ${name}`, () => {
      writeFileSync(
        join(project, 'api.ts'),
        `import { createApiClient, ApiError, type ApiClient } from '${pkg.name}/api'\nexport const api: ApiClient = createApiClient({ domain: 'example.com', clientId: 'id' })\nexport const isApiError = (e: unknown) => e instanceof ApiError\n`
      )
      const options = {
        strict: true,
        noEmit: true,
        skipLibCheck: false,
        lib: ['ES2020'],
        types: [],
        ...compilerOptions
      }
      writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({ compilerOptions: options, files: ['api.ts'] }))
      run(tsc, ['-p', 'tsconfig.json'], project)
    })
  typecheckApi('from a CommonJS project (node16)', { module: 'node16', moduleResolution: 'node16' })
  typecheckApi('from a bundler project', { module: 'ESNext', moduleResolution: 'bundler' })
  typecheckApi('with the legacy node resolution', { module: 'CommonJS', moduleResolution: 'node10' })

  // Deep imports of the type declarations, as in `@reachfive/identity-core/es/main/oAuthClient`: integrators
  // (the UI SDK among them) rely on them, so the `exports` map must keep resolving them to the root types.
  const typecheckDeepImport = (name, compilerOptions) =>
    step(`deep type imports resolve ${name}`, () => {
      writeFileSync(
        join(project, 'deep.ts'),
        `import type { Client } from '${pkg.name}/es/main/oAuthClient'\nimport type { Client as CjsClient } from '${pkg.name}/cjs/main.js'\nexport type Both = [Client, CjsClient]\n`
      )
      const options = { strict: true, noEmit: true, skipLibCheck: false, lib: ['ES2020', 'DOM'], ...compilerOptions }
      writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({ compilerOptions: options, files: ['deep.ts'] }))
      run(tsc, ['-p', 'tsconfig.json'], project)
    })
  typecheckDeepImport('from a CommonJS project (node16)', { module: 'node16', moduleResolution: 'node16' })
  typecheckDeepImport('from a bundler project', { module: 'ESNext', moduleResolution: 'bundler' })
  typecheckDeepImport('with the legacy node resolution', { module: 'CommonJS', moduleResolution: 'node10' })

  // The declarations of the api entry point must promise exactly the values its bundles export: a value
  // declared but missing would compile and then throw at runtime.
  const apiValues = ['ApiError', 'createApiClient']
  step('the api declarations export exactly the runtime values', () => {
    const runtime = Object.keys(require(join(installed, 'cjs', 'api.js'))).filter((key) => key !== '__esModule')
    if (runtime.sort().join() !== apiValues.join()) throw new Error(`runtime exports: ${runtime.join(', ')}`)
    writeFileSync(
      join(project, 'values.ts'),
      `import * as api from '${pkg.name}/api'\nexport const values: Record<keyof typeof api, true> = { ${apiValues.map((v) => `${v}: true`).join(', ')} }\n`
    )
    const options = {
      strict: true,
      noEmit: true,
      lib: ['ES2020'],
      types: [],
      module: 'node16',
      moduleResolution: 'node16'
    }
    writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({ compilerOptions: options, files: ['values.ts'] }))
    run(tsc, ['-p', 'tsconfig.json'], project)
  })

  step('the <script> bundles load from the installed package', () => {
    run('node', [join(root, 'scripts', 'smoke-umd.cjs')], installed)
  })
} catch (error) {
  console.error(error.stdout || '', error.stderr || '', error.message)
  process.exitCode = 1
} finally {
  rmSync(work, { recursive: true, force: true })
}
