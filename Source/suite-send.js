// SPDX-License-Identifier: MIT
// Send and receive: the set travels as a still, a transparent cut-out or a turning loop; artwork arrives
// as standing cards, with separate layers standing one behind another like a paper theatre.
export function installSend({uid,object,getProject,current,selectedIds,commit,addObject,decodeAssets,load,validate,frames,status}) {
  const Suite = window.JagoSuite;
  if (!Suite) return null;
  const key = (p, l) => Suite.key(p, l);
  const visible = () => getProject().objects.filter(o => o.visible);
  const adapter = {
    id: 'workshop', lastSource: null, ready: async () => {},
    separateLabel: 'Each object',
    canSeparate: () => visible().length > 1 && visible().length <= 12,
    seconds: () => Math.min(12, getProject().duration),
    receivePurposes: [['card', 'A standing card'], ['wrap', 'Artwork on the selected object']],
    note: 'Sends the view from your output camera. A clear background leaves out the floor and backdrop.',
    hasLinked: p => p.layers.some(l => getProject().objects.some(o => o.suiteKey === key(p, l))),
    configureReceive() {
      const target = current();
      document.querySelector('#suitePurpose [value=wrap]').disabled = !target || target.locked || target.type === 'solid';
    },
    async export(o) {
      const project = getProject();
      let plans = [{id: 'set', name: project.name, ids: null}];
      if (o.scope === 'selected') {
        if (!selectedIds().length) throw Error('Select an object first.');
        plans = [{id: selectedIds()[0], name: current()?.name || project.name, ids: selectedIds()}];
      }
      if (o.separate) plans = visible().filter(v => o.scope !== 'selected' || selectedIds().includes(v.id)).map(v => ({id: v.id, name: v.name, ids: [v.id]}));
      const [width, height] = Suite.dimensions(project.outputWidth, project.outputHeight, o.maxEdge);
      if (width * height * plans.length * o.count > 96000000) throw Error('Choose a smaller size, fewer frames or one picture.');
      const layers = [];
      for (const plan of plans) {
        const images = await frames({width, height, count: o.count, seconds: o.seconds, ids: plan.ids, alpha: o.alpha || o.separate, progress: i => o.progress(layers.length * o.count + i, plans.length * o.count)});
        layers.push({id: plan.id, name: plan.name.slice(0, 160), blend: 'source-over', frames: images.map((src, i) => ({time: i * o.seconds / o.count, duration: o.seconds / o.count, src}))});
      }
      return {format: 'jago-studio-transfer', version: 1, id: crypto.randomUUID(), sourceStudio: 'workshop', sourceProjectId: project.suiteProjectId || 'workshop-' + project.name.slice(0, 80), name: project.name, width, height, seconds: o.seconds, frameRate: o.count / o.seconds, layers, original: o.original ? {studio: 'workshop', extension: '.jago3d', data: project} : null};
    },
    async import(p, o) {
      const made = p.layers.map((l, i) => ({key: key(p, l), name: l.name.slice(0, 120), texture: l.frames[0].src, z: (i - p.layers.length + 1) * 18}));
      if (o.purpose === 'wrap' && made.length !== 1) throw Error('Send one picture to put it on an object.');
      const across = 110, tall = across * p.height / p.width;
      if (o.mode === 'new') {
        const {fresh} = adapter;
        await load({...fresh(), name: p.name, objects: made.map(m => object('image', {id: uid(), name: m.name, texture: m.texture, suiteKey: m.key, width: across, height: tall, z: m.z}))});
      } else {
        await decodeAssets({objects: made.map(m => ({texture: m.texture}))});
        const target = current()?.id;
        const done = commit(() => {
          const objects = getProject().objects;
          for (const m of made) {
            const linked = o.mode === 'update' && objects.find(v => v.suiteKey === m.key);
            const on = linked || o.purpose === 'wrap' && objects.find(v => v.id === target);
            if (on) Object.assign(on, {texture: m.texture, suiteKey: m.key});
            else addObject(object('image', {id: uid(), name: m.name, texture: m.texture, suiteKey: m.key, width: across, height: tall, z: m.z}));
          }
          validate(getProject());
        }, {frame: o.mode !== 'update'});
        if (!done) throw Error('The artwork did not fit in this set.');
      }
      adapter.lastSource = p.sourceStudio;
      status(p.layers.some(l => l.frames.length > 1) ? 'The first frame of the loop is on the card.' : 'Artwork added.');
    },
    captureDocument: () => getProject(),
    restoreDocument: load
  };
  Suite.register(adapter);
  return adapter;
}
