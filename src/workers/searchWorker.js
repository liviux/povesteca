import { buildSearchStateSync, runSearch } from '../catalog-logic.js';
import { label, ENUMS } from '../i18n.js';

let indexState = null;

self.onmessage = (e) => {
  const msg = e.data;
  if (msg?.type === 'build') {
    const storyById = new Map(msg.stories);
    const sourceById = new Map(msg.sources);
    const collectionOf = new Map(msg.collectionOf);
    const peopleByVersion = new Map(msg.peopleByVersion);
    indexState = buildSearchStateSync(msg.versions, { storyById, sourceById, collectionOf, peopleByVersion, label, ENUMS });
    self.postMessage({ type: 'ready', seq: msg.seq });
  } else if (msg?.type === 'search') {
    const res = runSearch(indexState, msg.q);
    self.postMessage({ type: 'result', reqId: msg.reqId, entries: res ? [...res] : null });
  }
};
