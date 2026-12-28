(() => {
  const BUCKET = 'catalyst-media';
  const MAX_FILE_SIZE = 50 * 1024 * 1024;
  const FILE_TYPES = {
    image: {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'image/avif': 'avif'
    },
    video: {
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov'
    }
  };
  const EXPERIMENTS = new Set(['vitamin', 'cell', 'filter', 'aspirin', 'oscillating']);
  const config = window.CATALYST_MEDIA_CONFIG || {};
  const supabaseUrl = typeof config.supabaseUrl === 'string' ? config.supabaseUrl.replace(/\/+$/, '') : '';
  const anonKey = typeof config.anonKey === 'string' ? config.anonKey.trim() : '';

  function isConfigured() {
    return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) && anonKey.length > 0;
  }

  function setStatus(message) {
    const status = document.getElementById('mediaStatus');
    if (status) status.textContent = message;
  }

  function setEmptyMessage(grid, message) {
    const empty = document.createElement('div');
    empty.className = 'media-empty';
    empty.textContent = message;
    grid.replaceChildren(empty);
  }

  async function apiRequest(path, options = {}) {
    const response = await fetch(`${supabaseUrl}${path}`, {
      ...options,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        ...options.headers
      }
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`서버 응답 ${response.status}${detail ? `: ${detail}` : ''}`);
    }
    const body = await response.text();
    return body ? JSON.parse(body) : null;
  }

  function publicMediaUrl(path) {
    return `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;
  }

  function createMediaItem(record) {
    const item = document.createElement('div');
    item.className = 'media-item';

    const media = document.createElement(record.media_type === 'image' ? 'img' : 'video');
    media.src = publicMediaUrl(record.object_path);
    if (record.media_type === 'image') {
      media.alt = record.file_name;
      media.loading = 'lazy';
    } else {
      media.controls = true;
      media.preload = 'metadata';
    }

    const name = document.createElement('div');
    name.className = 'media-name';
    name.textContent = record.file_name;
    item.append(media, name);
    return item;
  }

  async function loadSharedMedia(experimentId) {
    const grid = document.getElementById('mediaGrid');
    if (!grid || !EXPERIMENTS.has(experimentId)) return;
    if (!isConfigured()) {
      setEmptyMessage(grid, '공유 업로드를 사용하려면 media-config.js에 Supabase URL과 anon 키를 설정하세요.');
      setStatus('아직 공유 저장소가 설정되지 않았습니다.');
      return;
    }

    setEmptyMessage(grid, '공유된 자료를 불러오는 중입니다.');
    setStatus('');
    try {
      const query = new URLSearchParams({
        select: 'id,experiment_id,media_type,file_name,object_path,created_at',
        experiment_id: `eq.${experimentId}`,
        order: 'created_at.desc',
        limit: '100'
      });
      const records = await apiRequest(`/rest/v1/experiment_media?${query}`);
      if (document.getElementById('mediaGrid') !== grid || current !== experimentId) return;
      if (!records.length) {
        setEmptyMessage(grid, '이 실험에 공유된 자료가 아직 없습니다.');
        return;
      }
      grid.replaceChildren(...records.map(createMediaItem));
    } catch (error) {
      setEmptyMessage(grid, '공유 자료를 불러오지 못했습니다.');
      setStatus(`자료 목록을 불러오지 못했습니다. Supabase 설정과 정책을 확인하세요. ${error.message}`);
    }
  }

  async function uploadFile(file, mediaType, experimentId) {
    const extension = FILE_TYPES[mediaType][file.type];
    if (!extension) throw new Error('지원하지 않는 파일 형식입니다.');
    if (file.size > MAX_FILE_SIZE) throw new Error('파일 크기는 50 MB 이하여야 합니다.');
    if (!file.size) throw new Error('빈 파일은 업로드할 수 없습니다.');

    const path = `${experimentId}/${crypto.randomUUID()}.${extension}`;
    const encodedPath = path.split('/').map(encodeURIComponent).join('/');
    await apiRequest(`/storage/v1/object/${BUCKET}/${encodedPath}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'x-upsert': 'false' },
      body: file
    });

    await apiRequest('/rest/v1/experiment_media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        experiment_id: experimentId,
        media_type: mediaType,
        file_name: file.name.slice(0, 255),
        object_path: path
      })
    });
  }

  async function previewMedia(event, mediaType) {
    const input = event.target;
    const files = Array.from(input.files || []);
    input.value = '';
    const experimentId = typeof current === 'string' ? current : '';
    if (!files.length) return;
    if (!isConfigured()) {
      setStatus('공유 업로드가 아직 설정되지 않았습니다. media-config.js 설정이 필요합니다.');
      return;
    }
    if (!EXPERIMENTS.has(experimentId)) {
      setStatus('현재 실험을 확인할 수 없어 업로드하지 못했습니다.');
      return;
    }

    let uploaded = 0;
    const errors = [];
    for (const file of files) {
      try {
        await uploadFile(file, mediaType, experimentId);
        uploaded += 1;
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    }

    await loadSharedMedia(experimentId);
    if (errors.length) {
      setStatus(`${uploaded}개 업로드 완료. 실패 ${errors.length}개: ${errors.join(' / ')}`);
    } else {
      setStatus(`${uploaded}개 자료를 업로드해 이 실험의 모든 방문자와 공유했습니다.`);
    }
  }

  window.loadSharedMedia = loadSharedMedia;
  window.previewMedia = previewMedia;
})();
