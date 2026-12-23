// SPDX-License-Identifier: MIT
// Brings models from other programs in as editable Workshop parts: GLB, glTF, OBJ, STL, 3MF and PLY.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {MTLLoader} from 'three/addons/loaders/MTLLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {PLYLoader} from 'three/addons/loaders/PLYLoader.js';
import {ThreeMFLoader} from 'three/addons/loaders/3MFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

export const modelFile = /\.(glb|gltf|obj|stl|3mf|ply)$/i;
const MOST = 100_000, PARTS = 32, MAP_LIMIT = 1_900_000;
const known = /^(KHR_materials_\w+|KHR_mesh_quantization|KHR_texture_transform|EXT_meshopt_compression|KHR_lights_punctual)$/;
const base = name => decodeURIComponent(String(name)).split(/[\\/]/).pop().toLowerCase();

// Chosen files answer for each other by name. Nothing is ever fetched from anywhere else.
function companions(files) {
  const urls = new Map(), missing = new Set(), manager = new T.LoadingManager();
  for (const f of files) urls.set(base(f.name), URL.createObjectURL(f));
  manager.setURLModifier(url => {
    if (/^(data|blob):/.test(url)) return url;
    const own = urls.get(base(url));
    if (own) return own;
    missing.add(base(url));
    return 'data:,';
  });
  return {manager, missing, close: () => urls.forEach(url => URL.revokeObjectURL(url))};
}
function checkGLB(bytes) {
  const header = new DataView(bytes), length = bytes.byteLength > 20 ? header.getUint32(12, true) : 0;
  if (bytes.byteLength < 20 || header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== bytes.byteLength ||
      header.getUint32(16, true) !== 0x4e4f534a || length > bytes.byteLength - 20) throw Error('Choose a valid GLB 2.0 file.');
  return JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length)));
}
function checkSpec(spec) {
  const needs = (spec.extensionsRequired || []).filter(name => !known.test(name));
  if (needs.length) throw Error('This model is saved with ' + needs.join(', ') + '. Export it again without compression.');
  if ((spec.nodes?.length || 0) > 5000 || (spec.accessors || []).some(a => !Number.isInteger(a.count) || a.count < 0) ||
      (spec.accessors || []).reduce((n, a) => n + a.count, 0) > 30_000_000) throw Error('This model is too large to open.');
}
async function load(main, files) {
  const kind = main.name.split('.').pop().toLowerCase(), set = companions(files), bytes = await main.arrayBuffer(), text = () => new TextDecoder().decode(bytes);
  try {
    let root;
    if (kind === 'glb' || kind === 'gltf') {
      const spec = kind === 'glb' ? checkGLB(bytes) : JSON.parse(text());
      for (const entry of [...spec.buffers || [], ...spec.images || []]) if (entry.uri && !entry.uri.startsWith('data:') && !files.some(f => base(f.name) === base(entry.uri))) set.missing.add(base(entry.uri));
      checkSpec(spec);
      const loader = new GLTFLoader(set.manager).setMeshoptDecoder(MeshoptDecoder);
      root = (await loader.parseAsync(kind === 'glb' ? bytes : text(), '').catch(error => {
        if (set.missing.size) return {scene: null};
        throw error;
      })).scene;
      const buffers = (spec.buffers || []).map(b => b.uri).filter(uri => uri && !uri.startsWith('data:') && set.missing.has(base(uri)));
      if (!root || buffers.length) throw Error('Choose ' + [...set.missing].join(', ') + ' together with the model file.');
    } else if (kind === 'obj') {
      const source = text(), loader = new OBJLoader(set.manager), library = files.find(f => /\.mtl$/i.test(f.name));
      if (library) {
        const loaded = new Promise(done => { set.manager.onLoad = done; setTimeout(done, 8000); });
        const materials = new MTLLoader(set.manager).parse(await library.text(), '');
        materials.preload();
        loader.setMaterials(materials);
        if (/^\s*map_Kd\s/im.test(await library.text())) await loaded;
      } else if (/^mtllib\s/m.test(source)) set.missing.add(base(source.match(/^mtllib\s+(.+)$/m)[1].trim()));
      root = loader.parse(source);
    } else if (kind === 'stl' || kind === 'ply') {
      const geometry = kind === 'stl' ? new STLLoader().parse(bytes) : new PLYLoader().parse(bytes);
      if (kind === 'ply' && !geometry.index) throw Error('This PLY holds points without faces.');
      root = new T.Group().add(new T.Mesh(geometry, new T.MeshStandardMaterial({color: '#c9c4b8', roughness: .7, vertexColors: !!geometry.getAttribute('color')})));
    } else root = new ThreeMFLoader(set.manager).parse(bytes);
    // Print formats stand on Z and are drawn in millimetres.
    if (kind === 'stl' || kind === '3mf') root.rotation.x = -Math.PI / 2;
    return {root, real: kind === 'stl' || kind === '3mf', missing: [...set.missing]};
  } finally { setTimeout(set.close, 10_000); }
}

function picture(image, {multiply = null, channel = -1, alpha = true} = {}) {
  for (let edge = 1024; edge >= 64; edge /= 2) {
    const ratio = Math.min(1, edge / Math.max(image.width, image.height)), canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));
    const context = canvas.getContext('2d', {willReadFrequently: true});
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (multiply || channel >= 0 || !alpha) {
      const data = context.getImageData(0, 0, canvas.width, canvas.height), p = data.data;
      for (let i = 0; i < p.length; i += 4) {
        if (channel >= 0) p[i] = p[i + 1] = p[i + 2] = p[i + channel] * multiply;
        else if (multiply) for (let c = 0; c < 3; c++) p[i + c] *= multiply[c];
        if (!alpha) p[i + 3] = 255;
      }
      context.putImageData(data, 0, 0);
    }
    const url = canvas.toDataURL('image/png');
    if (url.length < MAP_LIMIT) return url;
  }
  throw Error('A texture in this model is too detailed to bring in.');
}
function plain(r, g = r, b = r) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 4;
  const context = canvas.getContext('2d');
  context.fillStyle = `rgb(${r},${g},${b})`;
  context.fillRect(0, 0, 4, 4);
  return canvas.toDataURL('image/png');
}
const grey = value => plain(Math.round(Math.max(0, Math.min(1, value)) * 255));
function surface(material, uvs) {
  const colour = material.color || new T.Color('#ffffff'), rough = material.isMeshBasicMaterial ? 1 : material.roughness ?? (material.shininess !== undefined ? Math.max(.25, 1 - Math.sqrt(material.shininess) / 32) : .7),
    metal = material.metalness ?? 0, image = map => map?.image?.width ? map.image : null, out = {texture: null, maps: null, rough, metal, colour: '#' + colour.getHexString()};
  if (!uvs) return out;
  const srgb = colour.clone().convertLinearToSRGB(), tinted = colour.getHex() !== 0xffffff;
  const map = image(material.map), normal = image(material.normalMap), roughness = image(material.roughnessMap), metallic = image(material.metalnessMap);
  if (map) out.texture = picture(map, {multiply: tinted ? srgb.toArray() : null, alpha: material.transparent || material.alphaTest > 0});
  if (normal || roughness || metallic) {
    out.texture ||= plain(...srgb.toArray().map(v => Math.round(v * 255)));
    out.maps = {
      normal: normal ? picture(normal, {alpha: false}) : plain(128, 128, 255),
      roughness: roughness ? picture(roughness, {channel: 1, multiply: rough, alpha: false}) : grey(rough),
      metallic: metallic ? picture(metallic, {channel: 2, multiply: metal, alpha: false}) : grey(metal)
    };
  }
  return out;
}

// Every triangle in place, whatever pose, instance or material group it came from.
function* pieces(root) {
  const meshes = [];
  root.updateMatrixWorld(true);
  root.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh); });
  for (const mesh of meshes) {
    const geometry = mesh.geometry, position = geometry.getAttribute('position');
    if (!position?.count) continue;
    const uv = geometry.getAttribute('uv'), tone = geometry.getAttribute('color'), index = geometry.index, total = index?.count || position.count,
      materials = Array.isArray(mesh.material) ? mesh.material : null, groups = materials && geometry.groups.length ? geometry.groups : [{start: 0, count: total, materialIndex: 0}];
    for (let copy = 0; copy < (mesh.isInstancedMesh ? Math.min(mesh.count, 500) : 1); copy++) {
      const matrix = mesh.matrixWorld.clone(), own = new T.Matrix4();
      if (mesh.isInstancedMesh) { mesh.getMatrixAt(copy, own); matrix.multiply(own); }
      for (const group of groups) {
        const material = (materials ? materials[group.materialIndex] : mesh.material) || new T.MeshStandardMaterial(), numbers = new Map(), vertices = [], uvs = uv ? [] : null, triangles = [], tint = [0, 0, 0], point = new T.Vector3();
        for (let i = group.start; i < Math.min(total, group.start + group.count); i++) {
          const from = index ? index.getX(i) : i;
          let at = numbers.get(from);
          if (at === undefined) {
            at = vertices.length / 3;
            numbers.set(from, at);
            mesh.getVertexPosition(from, point).applyMatrix4(matrix);
            if (!Number.isFinite(point.x + point.y + point.z)) throw Error('This model contains a damaged point.');
            vertices.push(point.x, point.y, point.z);
            if (uvs) uvs.push(uv.getX(from), 1 - uv.getY(from));
            if (tone) { tint[0] += tone.getX(from); tint[1] += tone.getY(from); tint[2] += tone.getZ(from); }
          }
          triangles.push(at);
        }
        triangles.length -= triangles.length % 3;
        if (matrix.determinant() < 0) for (let i = 0; i < triangles.length; i += 3) [triangles[i + 1], triangles[i + 2]] = [triangles[i + 2], triangles[i + 1]];
        if (triangles.length) yield {name: (mesh.name || mesh.parent?.name || material.name || '').trim(), material, tint: tone && material.vertexColors ? tint.map(v => v / numbers.size) : null, vertices, uvs, triangles};
      }
    }
  }
}
function join(list) {
  const first = list[0], out = {...first, name: first.material.name || first.name, vertices: [], uvs: list.every(p => p.uvs) ? [] : null, triangles: []};
  for (const part of list) {
    const from = out.vertices.length / 3;
    for (const v of part.vertices) out.vertices.push(v);
    if (out.uvs) for (const v of part.uvs) out.uvs.push(v);
    for (const v of part.triangles) out.triangles.push(v + from);
  }
  return out;
}
function weld(part) {
  const seen = new Map(), to = [], vertices = [], uvs = part.uvs ? [] : null;
  for (let i = 0; i < part.vertices.length / 3; i++) {
    const key = part.vertices.slice(i * 3, i * 3 + 3).map(Math.fround).join() + (uvs ? '|' + part.uvs[i * 2].toFixed(5) + ',' + part.uvs[i * 2 + 1].toFixed(5) : '');
    let at = seen.get(key);
    if (at === undefined) {
      at = vertices.length / 3;
      seen.set(key, at);
      vertices.push(part.vertices[i * 3], part.vertices[i * 3 + 1], part.vertices[i * 3 + 2]);
      uvs?.push(part.uvs[i * 2], part.uvs[i * 2 + 1]);
    }
    to.push(at);
  }
  const triangles = [];
  for (let i = 0; i < part.triangles.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => to[part.triangles[i + k]]);
    if (a !== b && b !== c && c !== a) triangles.push(a, b, c);
  }
  return {...part, vertices, uvs, triangles};
}
function thin(part, triangles) {
  const goal = Math.max(12, Math.floor(triangles)) * 3, positions = new Float32Array(part.vertices), source = new Uint32Array(part.triangles);
  let [indices] = MeshoptSimplifier.simplify(source, positions, 3, goal, .02);
  if (indices.length > goal * 1.1) [indices] = MeshoptSimplifier.simplifySloppy(source, positions, 3, null, goal, .1);
  const to = new Map(), vertices = [], uvs = part.uvs ? [] : null, out = [];
  for (const from of indices) {
    let at = to.get(from);
    if (at === undefined) {
      at = vertices.length / 3;
      to.set(from, at);
      vertices.push(part.vertices[from * 3], part.vertices[from * 3 + 1], part.vertices[from * 3 + 2]);
      uvs?.push(part.uvs[from * 2], part.uvs[from * 2 + 1]);
    }
    out.push(at);
  }
  return {...part, vertices, uvs, triangles: out};
}
// Workshop shades across shared points, so a corner sharper than 35 degrees needs a point for each side.
function crease(part) {
  const {vertices: v, triangles: t} = part, faces = t.length / 3, normals = new Float32Array(faces * 3), around = Array.from({length: v.length / 3}, () => []), limit = Math.cos(35 * Math.PI / 180);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let f = 0; f < faces; f++) {
    a.fromArray(v, t[f * 3] * 3); b.fromArray(v, t[f * 3 + 1] * 3).sub(a); c.fromArray(v, t[f * 3 + 2] * 3).sub(a);
    b.cross(c).normalize().toArray(normals, f * 3);
    for (let k = 0; k < 3; k++) around[t[f * 3 + k]].push(f * 3 + k);
  }
  const vertices = v.slice(), uvs = part.uvs?.slice() || null, triangles = t.slice();
  around.forEach((corners, point) => {
    const sides = [];
    for (const corner of corners) {
      const f = Math.floor(corner / 3) * 3, side = sides.find(s => s.some(g => normals[f] * normals[g] + normals[f + 1] * normals[g + 1] + normals[f + 2] * normals[g + 2] >= limit));
      if (side) { side.push(f); triangles[corner] = side.at; continue; }
      const next = [f];
      next.at = sides.length ? vertices.length / 3 : point;
      if (sides.length) { vertices.push(v[point * 3], v[point * 3 + 1], v[point * 3 + 2]); uvs?.push(uvs[point * 2], uvs[point * 2 + 1]); }
      sides.push(next);
      triangles[corner] = next.at;
    }
  });
  return {...part, vertices, uvs, triangles};
}
const round = (value, places) => Math.round(value * places) / places;

export async function readModel(input, object, {room = 64} = {}) {
  const files = [...(input.length === undefined ? [input] : input)], main = files.find(f => modelFile.test(f.name));
  if (!main) throw Error('Choose a GLB, glTF, OBJ, STL, 3MF or PLY model.');
  if (files.reduce((n, f) => n + f.size, 0) > 120_000_000) throw Error('Choose a model under 120 MB.');
  if (room < 1) throw Error('This project already has 64 objects. Combine or delete some first.');
  await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
  let loaded;
  try { loaded = await load(main, files); }
  catch (error) { throw /^(Choose|This|A )/.test(error.message) ? error : Error('This file could not be read as a model. It may be damaged.'); }
  const {root, real, missing} = loaded, materials = new Set();
  try {
    let parts = [];
    for (const part of pieces(root)) { materials.add(part.material); parts.push(part); }
    if (!parts.length) throw Error('This model has no surfaces to show.');
    const before = parts.reduce((n, p) => n + p.triangles.length / 3, 0), pieceCount = parts.length, most = Math.min(PARTS, room);
    if (before > 6_000_000) throw Error('This model has over 6 million triangles. Export a lighter copy.');
    if (parts.length > most) {
      const same = new Map();
      for (const p of parts) same.set(p.material, [...(same.get(p.material) || []), p]);
      parts = [...same.values()].map(join);
      if (parts.length > most) parts = [...parts.sort((p, q) => q.triangles.length - p.triangles.length).slice(0, most - 1), join(parts.slice(most - 1))];
    }
    parts = parts.map(weld).filter(p => p.triangles.length);
    let after = parts.reduce((n, p) => n + p.triangles.length / 3, 0);
    if (after > MOST) { const share = MOST * .97 / after; parts = parts.map(p => thin(p, p.triangles.length / 3 * share)).filter(p => p.triangles.length); after = parts.reduce((n, p) => n + p.triangles.length / 3, 0); }
    if (!parts.length || after > MOST * 1.2) throw Error('This model is too intricate to simplify. Export a lighter copy.');
    parts = parts.map(p => ({...crease(p), bounds: new T.Box3().setFromArray(p.vertices)}));
    const all = parts.reduce((box, p) => box.union(p.bounds), new T.Box3()), centre = all.getCenter(new T.Vector3()), size = all.getSize(new T.Vector3()), widest = Math.max(size.x, size.y, size.z, 1e-6),
      exact = real && widest <= 500 && widest >= 1, factor = exact ? 1 : Math.min(100000, 450 / widest), group = crypto.randomUUID(), title = main.name.replace(modelFile, ''), looks = new Map();
    const objects = parts.map((part, i) => {
      const origin = part.bounds.getCenter(new T.Vector3()), dimensions = part.bounds.getSize(new T.Vector3()).multiplyScalar(factor), key = part.material.uuid + !!part.uvs, look = looks.get(key) || surface(part.material, part.uvs);
      looks.set(key, look);
      return object('mesh', {
        name: (part.name || (parts.length > 1 ? title + ' ' + (i + 1) : title)).slice(0, 120), group, groupName: title.slice(0, 80),
        vertices: part.vertices.map((value, k) => round((value - origin.getComponent(k % 3)) * factor, 10000)),
        triangles: part.triangles, meshUVs: part.uvs?.map(v => round(Math.max(-9999, Math.min(9999, v)), 100000)) || null, texture: look.texture, ...(look.maps ? {surfaceMaps: look.maps} : {}),
        colour: part.tint ? '#' + new T.Color(...part.tint).getHexString() : look.colour, meshRoughness: look.rough, meshMetalness: look.metal,
        width: Math.max(.1, round(dimensions.x, 10000)), height: Math.max(.1, round(dimensions.y, 10000)), depth: Math.max(.1, round(dimensions.z, 10000)),
        x: (origin.x - centre.x) * factor, y: (origin.y - all.min.y) * factor, z: (origin.z - centre.z) * factor
      });
    });
    const number = n => Math.round(n).toLocaleString('en'), notes = [objects.length === 1 ? 'Imported ' + title + '.' : 'Imported ' + title + ' in ' + objects.length + ' parts. Ctrl-click picks one.'];
    if (parts.length < pieceCount) notes.push(pieceCount + ' pieces were joined by material.');
    if (before > MOST) notes.push('Simplified from ' + number(before) + ' to ' + number(after) + ' triangles.');
    if (exact) notes.push('Kept at its real size, ' + size.toArray().map(v => round(v, 10)).join(' × ') + ' mm.');
    if (missing.length) notes.push('Choose ' + missing.slice(0, 3).join(', ') + ' together with the model to bring in its colours.');
    return {objects, note: notes.join(' ')};
  } finally {
    root.traverse(mesh => { mesh.geometry?.dispose(); });
    for (const m of materials) { for (const value of Object.values(m)) if (value?.isTexture) { value.dispose(); value.image?.close?.(); } m.dispose(); }
  }
}
