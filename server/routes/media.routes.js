import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { SERVER_ROOT } from '../config/env.js';
import { queryAll, queryGet, queryRun, runTransaction } from '../database/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { postProcessUploadedFile, uploadMedia } from '../middleware/upload.js';
import { logActivity } from '../utils/activity.js';
import { findMediaReferences, propagateMediaUrlChange } from '../utils/mediaRefs.js';

const router = express.Router();
router.use(requireAuth);

// List media with search, folder, mime filter, and pagination
router.get('/', requirePermission('media:read'), (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 40)));
  const offset = (page - 1) * limit;
  const search = String(req.query.search || '').trim();
  const folder = String(req.query.folder || '').trim();
  const type = String(req.query.type || '').trim();

  const where = [`deleted_at IS NULL`];
  const params = [];

  if (search) {
    where.push(`(original_filename LIKE ? OR alt_text LIKE ? OR description LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (folder && folder !== 'all') {
    where.push(`folder = ?`);
    params.push(folder);
  }
  if (type === 'image') {
    where.push(`mime_type LIKE 'image/%'`);
  } else if (type === 'document') {
    where.push(`mime_type = 'application/pdf'`);
  }

  const whereSql = where.join(' AND ');
  const total = queryGet(`SELECT COUNT(*) AS c FROM media WHERE ${whereSql}`, ...params).c;
  const items = queryAll(
    `SELECT * FROM media WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset
  );
  const folders = queryAll(
    `SELECT folder, COUNT(*) AS count FROM media WHERE deleted_at IS NULL GROUP BY folder ORDER BY folder ASC`
  );

  res.json({
    success: true,
    data: { items, total, page, limit, totalPages: Math.ceil(total / limit) || 1, folders },
  });
});

// Upload single or multiple files
router.post(
  '/upload',
  requirePermission('media:write'),
  uploadMedia.array('files', 20),
  (req, res, next) => {
    try {
      const files = req.files || [];
      if (!files.length) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
      }
      const folder = String(req.body?.folder || 'general')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '') || 'general';
      const altText = String(req.body?.alt_text || '').trim();
      const description = String(req.body?.description || '').trim();

      const inserted = [];
      for (const file of files) {
        postProcessUploadedFile(file);
        const storedFilename = `custom/${file.filename}`;
        const filePath = `uploads/custom/${file.filename}`;
        const url = `/uploads/custom/${file.filename}`;
        const info = queryRun(
          `INSERT INTO media (original_filename, stored_filename, file_path, url, mime_type, file_size, alt_text, description, folder, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          file.originalname,
          storedFilename,
          filePath,
          url,
          file.mimetype,
          file.size,
          altText || path.parse(file.originalname).name,
          description,
          folder,
          req.user.id
        );
        const row = queryGet(`SELECT * FROM media WHERE id = ?`, Number(info.lastInsertRowid));
        inserted.push(row);
      }

      logActivity(req, {
        action: 'upload',
        module: 'media',
        entityId: inserted[0]?.id || null,
        summary: `Uploaded ${inserted.length} file(s) to folder "${folder}"`,
      });

      res.status(201).json({ success: true, data: inserted });
    } catch (err) {
      next(err);
    }
  }
);

// Check where a media asset is referenced
router.get('/:id/references', requirePermission('media:read'), (req, res) => {
  const id = Number(req.params.id);
  const media = queryGet(`SELECT * FROM media WHERE id = ? AND deleted_at IS NULL`, id);
  if (!media) return res.status(404).json({ success: false, message: 'Media not found' });
  const refs = findMediaReferences(id);
  res.json({ success: true, data: { media, ...refs } });
});

// Edit metadata (rename original_filename, alt_text, description, folder)
const metaSchema = z.object({
  original_filename: z.string().min(1).max(200).optional(),
  alt_text: z.string().max(300).optional(),
  description: z.string().max(1000).optional(),
  folder: z.string().min(1).max(60).optional(),
});

router.put('/:id', requirePermission('media:write'), (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = queryGet(`SELECT * FROM media WHERE id = ? AND deleted_at IS NULL`, id);
    if (!existing) return res.status(404).json({ success: false, message: 'Media not found' });

    const data = metaSchema.parse(req.body);
    const nextFolder = data.folder
      ? data.folder.toLowerCase().replace(/[^a-z0-9_-]/g, '') || existing.folder
      : existing.folder;

    queryRun(
      `UPDATE media SET original_filename = ?, alt_text = ?, description = ?, folder = ?, updated_at = datetime('now') WHERE id = ?`,
      data.original_filename?.trim() ?? existing.original_filename,
      data.alt_text ?? existing.alt_text,
      data.description ?? existing.description,
      nextFolder,
      id
    );

    const updated = queryGet(`SELECT * FROM media WHERE id = ?`, id);
    logActivity(req, {
      action: 'update',
      module: 'media',
      entityId: id,
      summary: `Updated media metadata for "${updated.original_filename}"`,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Replace media file in-place keeping stable media ID and updating URL references automatically
router.post(
  '/:id/replace',
  requirePermission('media:write'),
  uploadMedia.single('file'),
  (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const existing = queryGet(`SELECT * FROM media WHERE id = ? AND deleted_at IS NULL`, id);
      if (!existing) return res.status(404).json({ success: false, message: 'Media not found' });
      if (!req.file) return res.status(400).json({ success: false, message: 'Replacement file is required' });

      postProcessUploadedFile(req.file);
      const newStored = `custom/${req.file.filename}`;
      const newPath = `uploads/custom/${req.file.filename}`;
      const newUrl = `/uploads/custom/${req.file.filename}`;
      const oldUrl = existing.url;
      const oldDiskPath = path.join(SERVER_ROOT, existing.file_path);

      const updated = runTransaction((db) => {
        db.prepare(
          `UPDATE media SET
             original_filename = ?, stored_filename = ?, file_path = ?, url = ?,
             mime_type = ?, file_size = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(req.file.originalname, newStored, newPath, newUrl, req.file.mimetype, req.file.size, id);

        propagateMediaUrlChange(db, oldUrl, newUrl);
        return db.prepare(`SELECT * FROM media WHERE id = ?`).get(id);
      });

      // Only delete old custom upload file from disk (preserve downloaded originals in uploads/original/)
      if (existing.stored_filename.startsWith('custom/') && fs.existsSync(oldDiskPath)) {
        try {
          fs.unlinkSync(oldDiskPath);
        } catch (_) {
          // ignore unlink error
        }
      }

      logActivity(req, {
        action: 'replace',
        module: 'media',
        entityId: id,
        summary: `Replaced media #${id} with "${req.file.originalname}"`,
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Delete media (protected: blocks deletion when used by published content)
router.delete('/:id', requirePermission('media:delete'), (req, res) => {
  const id = Number(req.params.id);
  const existing = queryGet(`SELECT * FROM media WHERE id = ? AND deleted_at IS NULL`, id);
  if (!existing) return res.status(404).json({ success: false, message: 'Media not found' });

  const refs = findMediaReferences(id);
  if (refs.publishedRefs > 0) {
    return res.status(409).json({
      success: false,
      message: `Cannot delete "${existing.original_filename}": currently referenced by ${refs.publishedRefs} published item(s). Replace or unlink it first.`,
      data: refs,
    });
  }

  queryRun(`UPDATE media SET deleted_at = datetime('now') WHERE id = ?`, id);
  if (existing.stored_filename.startsWith('custom/')) {
    const diskPath = path.join(SERVER_ROOT, existing.file_path);
    if (fs.existsSync(diskPath)) {
      try {
        fs.unlinkSync(diskPath);
      } catch (_) {
        // ignore
      }
    }
  }

  logActivity(req, {
    action: 'delete',
    module: 'media',
    entityId: id,
    summary: `Deleted media "${existing.original_filename}"`,
  });
  res.json({ success: true, message: 'Media deleted successfully' });
});

export default router;
