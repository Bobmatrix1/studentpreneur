export const uploadToCloudflare = async (file: File | Blob) => {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  
  let ext = 'png';
  if (file.type.startsWith('audio/')) {
    ext = 'webm';
  } else if (file.type.startsWith('video/')) {
    ext = 'mp4';
  } else if (file.type) {
    const parts = file.type.split('/');
    if (parts.length > 1 && parts[1] && parts[1].length < 5) {
      ext = parts[1];
    }
  }
  const fileName = (file as File).name || `upload_${Date.now()}.${ext}`;
  const fileType = file.type || 'image/png';

  const tokenRes = await fetch(`http://${host}:5000/api/get-presigned-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, fileType })
  });

  if (!tokenRes.ok) throw new Error('Failed to get upload URL');
  const { uploadUrl, publicUrl } = await tokenRes.json();

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': fileType },
    body: file
  });

  if (!uploadRes.ok) throw new Error('Cloudflare R2 upload failed');

  return publicUrl;
};

export const deleteFromCloudflare = async (fileUrl: string) => {
  if (!fileUrl || fileUrl.startsWith('blob:')) return;
  try {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    await fetch(`http://${host}:5000/api/delete-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileUrl })
    }).catch(() => {});
  } catch (e) {
    console.warn("Could not delete file from cloud storage:", e);
  }
};
