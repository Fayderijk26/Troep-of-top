// Blijvende uploadwachtrij. Foto's staan in IndexedDB tot de server ze heeft bevestigd,
// zodat uploaden na wegvallende verbinding of het sluiten van de app verdergaat.
const DB = 'tot-uploads';
const TIMEOUT = 90000;
const fileKey = (id, k) => id + '-' + k;

const wrap = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export function idbStore(idb) {
  let opening = null;
  function open() {
    opening ??= new Promise((resolve, reject) => {
      // Safari laat het openen soms hangen. Wacht dan niet eindeloos.
      const timer = setTimeout(() => reject(new Error('opslag reageert niet')), 4000);
      const request = idb.open(DB, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('jobs', { keyPath: 'id' });
        request.result.createObjectStore('files');
      };
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        db.onclose = () => (opening = null);
        db.onversionchange = () => {
          db.close();
          opening = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        clearTimeout(timer);
        reject(request.error);
      };
    }).catch((error) => {
      opening = null;
      throw error;
    });
    return opening;
  }
  async function run(mode, work, retried) {
    const db = await open();
    let tx;
    try {
      tx = db.transaction(['jobs', 'files'], mode);
    } catch (error) {
      // iOS verbreekt de verbinding soms op de achtergrond: open één keer opnieuw.
      if (retried) throw error;
      opening = null;
      return run(mode, work, true);
    }
    const done = new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('opslaan mislukt'));
    });
    const [result] = await Promise.all([work(tx.objectStore('jobs'), tx.objectStore('files')), done]);
    return result;
  }
  return {
    all: () => run('readonly', (jobs) => wrap(jobs.getAll())),
    // Alles of niets: een halve toevoeging kan niet achterblijven.
    add: (list) =>
      run('readwrite', (jobs, files) => {
        for (const { job, buffers } of list) {
          jobs.add(job);
          buffers.forEach((buffer, k) => files.add(buffer, fileKey(job.id, k)));
        }
      }),
    save: (job) => run('readwrite', (jobs) => void jobs.put(job)),
    file: (id, k) => run('readonly', (_, files) => wrap(files.get(fileKey(id, k)))),
    dropFile: (id, k) => run('readwrite', (_, files) => void files.delete(fileKey(id, k))),
    remove: (job) =>
      run('readwrite', (jobs, files) => {
        jobs.delete(job.id);
        for (let k = 0; k < job.count; k++) files.delete(fileKey(job.id, k));
      }),
  };
}

export function memoryStore() {
  const jobs = new Map(),
    files = new Map();
  return {
    all: async () => [...jobs.values()].map((job) => ({ ...job })),
    add: async (list) => {
      for (const { job, buffers } of list) {
        jobs.set(job.id, { ...job });
        buffers.forEach((buffer, k) => files.set(fileKey(job.id, k), buffer));
      }
    },
    save: async (job) => void jobs.set(job.id, { ...job }),
    file: async (id, k) => files.get(fileKey(id, k)),
    dropFile: async (id, k) => void files.delete(fileKey(id, k)),
    remove: async (job) => {
      jobs.delete(job.id);
      for (let k = 0; k < job.count; k++) files.delete(fileKey(job.id, k));
    },
  };
}

const text = (error) => String(error?.message || error || '');
const isDuplicate = (error) =>
  error?.code === '23505' ||
  String(error?.statusCode || error?.status) === '409' ||
  /already exists|duplicate/i.test(text(error));

// Alleen een duidelijke weigering is definitief. Al het andere proberen we later opnieuw.
export function isRefused(error) {
  if (/jwt|"exp"|token/i.test(text(error))) return false;
  if (error?.code) return /^(22|23|42|P0)/.test(error.code);
  if (/row-level security|exceeded the maximum/i.test(text(error))) return true;
  const status = Number(error?.statusCode || error?.status) || 0;
  return status >= 400 && status < 500 && ![401, 408, 425, 429].includes(status);
}

export function createQueue({ client, explain, onChange, onItem, onSent, disk, wait = 5000 }) {
  const memory = memoryStore();
  const owner = new Map();
  let jobs = [],
    running = false,
    again = false,
    waiting = false,
    total = 0,
    tries = 0,
    timer = null;

  const storeOf = (job) => owner.get(job.id) || memory;
  const open = () => jobs.filter((job) => !job.failed);

  async function refresh() {
    const found = [];
    for (const store of [disk, memory]) {
      if (!store) continue;
      let list;
      try {
        list = await store.all();
      } catch {
        list = jobs.filter((job) => owner.get(job.id) === store);
      }
      for (const job of list) {
        owner.set(job.id, store);
        found.push(job);
      }
    }
    jobs = found.sort((a, b) => a.at - b.at);
    total = Math.max(total, open().length);
    onChange();
  }

  function limited(promise) {
    let clock;
    const late = new Promise((_, reject) => {
      clock = setTimeout(() => reject(new Error('Failed: verbinding te traag')), TIMEOUT);
    });
    return Promise.race([promise, late]).finally(() => clearTimeout(clock));
  }
  async function put(path, buffer) {
    const { error } = await limited(
      client()
        .storage.from('photos')
        .upload(path, new Blob([buffer], { type: 'image/jpeg' }), {
          contentType: 'image/jpeg',
          cacheControl: '0',
          upsert: false,
        })
    );
    // Het pad is uniek voor deze foto. Bestaat het al, dan kwam alleen het antwoord niet aan.
    if (error && !isDuplicate(error)) throw error;
  }
  const paths = (job) => Array.from({ length: job.count }, (_, k) => `${job.gid}/${job.id}-${k}.jpg`);
  const thumbPath = (job) => `${job.gid}/${job.id}-t.jpg`;

  async function send(job) {
    const store = storeOf(job),
      photos = paths(job);
    for (let k = 0; k < job.count; k++) {
      const buffer = await store.file(job.id, k);
      if (!buffer) continue; // Al geüpload in een eerdere poging.
      await put(photos[k], buffer);
      await store.dropFile(job.id, k);
    }
    await put(thumbPath(job), job.thumb);
    const { data, error } = await limited(
      client()
        .from('items')
        .insert({
          id: job.id,
          group_id: job.gid,
          photos,
          thumb: thumbPath(job),
          place: job.place,
          question: job.question,
        })
        .select()
        .single()
    );
    if (!error) return data;
    if (!isDuplicate(error)) throw error;
    const known = await limited(client().from('items').select('*').eq('id', job.id).maybeSingle());
    return known.data;
  }

  async function forget(job) {
    await storeOf(job).remove(job);
    owner.delete(job.id);
    jobs = jobs.filter((other) => other.id !== job.id);
  }

  async function drain(sent) {
    waiting = false;
    await refresh();
    for (let job; (job = open()[0]); ) {
      try {
        const row = await send(job);
        await forget(job);
        tries = 0;
        sent.set(job.gid, (sent.get(job.gid) || 0) + 1);
        if (row) onItem(row);
      } catch (error) {
        if (!isRefused(error)) {
          waiting = true;
          return;
        }
        job.failed = explain(error);
        await storeOf(job)
          .save(job)
          .catch(() => {});
      }
      onChange();
    }
  }

  // Eén venster tegelijk: de browser en een tweede tabblad delen dezelfde wachtrij.
  async function exclusive(work) {
    const locks = globalThis.navigator?.locks;
    if (!locks) return work();
    return locks.request('tot-uploads', { ifAvailable: true }, async (lock) => {
      if (lock) return work();
      await refresh();
      waiting = open().length > 0;
    });
  }

  async function run() {
    if (running) {
      again = true;
      return;
    }
    running = true;
    clearTimeout(timer);
    const sent = new Map();
    try {
      do {
        again = false;
        await exclusive(() => drain(sent));
      } while (again && !waiting);
    } catch {
      waiting = true;
    }
    running = false;
    if (waiting) timer = setTimeout(run, Math.min(wait * 2 ** tries++, 60000));
    if (!open().length) total = 0;
    onChange();
    for (const [gid, count] of sent) onSent(gid, count);
  }

  return {
    run,
    // Verbinding terug of app weer geopend: niet wachten op de volgende poging.
    wake() {
      tries = 0;
      if (open().length || !running) return run();
    },
    // Geeft terug of de foto's ook na het sluiten van de app bewaard blijven.
    async add(list) {
      let store = disk;
      try {
        if (!disk) throw new Error('geen opslag');
        await disk.add(list);
      } catch {
        store = memory;
        await memory.add(list);
      }
      for (const { job } of list) {
        owner.set(job.id, store);
        if (!jobs.some((other) => other.id === job.id)) jobs.push(job);
      }
      total += list.length;
      tries = 0;
      onChange();
      run();
      return store === disk;
    },
    async retry(gid) {
      for (const job of jobs)
        if (job.failed && (!gid || job.gid === gid)) {
          job.failed = '';
          await storeOf(job)
            .save(job)
            .catch(() => {});
        }
      total = open().length;
      tries = 0;
      return run();
    },
    async discard(gid) {
      for (const job of jobs.filter((j) => j.failed && (!gid || j.gid === gid))) {
        await forget(job);
        // Losse bestanden zonder voorwerp opruimen. Lukt dat niet, dan is dat geen probleem voor de gebruiker.
        Promise.resolve(client().storage.from('photos').remove([...paths(job), thumbPath(job)])).catch(
          () => {}
        );
      }
      onChange();
    },
    status(gid) {
      const mine = jobs.filter((job) => !gid || job.gid === gid);
      return {
        open: mine.filter((job) => !job.failed),
        failed: mine.filter((job) => job.failed),
        waiting,
        done: total ? Math.max(0, total - open().length) / total : 0,
      };
    },
  };
}
