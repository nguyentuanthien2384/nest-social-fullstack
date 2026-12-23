import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { unlink } from 'fs/promises';
import { diskStorage } from 'multer';
import { extname, join, resolve, sep } from 'path';

export const saveImageToDisk = (subFolder: string) => {
  const uploadPath = join(process.cwd(), 'uploads', subFolder);

  return diskStorage({
    destination: (req, file, cb) => {
      if (!existsSync(uploadPath)) {
        mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    },

    filename: (req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      const uniqueName = `${Date.now()}-${randomUUID()}${ext}`;
      cb(null, uniqueName);
    },
  });
};

const toRelativeUploadPath = (fileUrl?: string | null): string | null => {
  if (!fileUrl) return null;

  let rawPath = fileUrl.trim();
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    try {
      const parsed = new URL(rawPath);
      if (!parsed.pathname.startsWith('/uploads/')) {
        return null;
      }
      rawPath = parsed.pathname;
    } catch {
      return null;
    }
  }

  const normalizedPath = rawPath.replace(/^\/+/, '');
  if (!normalizedPath.startsWith('uploads/')) {
    return null;
  }

  return normalizedPath;
};

export const deleteLocalUpload = async (
  fileUrl?: string | null,
): Promise<void> => {
  const normalizedPath = toRelativeUploadPath(fileUrl);
  if (!normalizedPath) return;

  const uploadsRoot = resolve(process.cwd(), 'uploads');
  const targetPath = resolve(process.cwd(), normalizedPath);

  // Chặn path traversal ra ngoài thư mục uploads
  if (!targetPath.startsWith(uploadsRoot + sep)) {
    return;
  }

  try {
    await unlink(targetPath);
  } catch {
    // Bỏ qua nếu file không tồn tại trên ổ đĩa
  }
};

export const extractLocalUploadUrls = (content?: string | null): string[] => {
  if (!content) return [];

  const urls = new Set<string>();
  const imageRegex = /!\[.*?\]\((.*?)\)/g;
  let match: RegExpExecArray | null;

  while ((match = imageRegex.exec(content)) !== null) {
    const candidate = match[1]?.trim();
    if (toRelativeUploadPath(candidate)) {
      urls.add(candidate);
    }
  }

  return Array.from(urls);
};
