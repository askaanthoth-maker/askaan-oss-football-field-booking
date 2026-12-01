/**
 * Pitch Link Service — Quản lý quan hệ Sân Gộp / Sân Liên Kết 2 chiều (ST-32)
 * ----------------------------------------------------------------------------
 * - Cha (Sân Gộp, VD: Sân 7 Tổng Hợp) liên kết với nhiều Con (Sân đơn: 5A, 5B, 5C).
 * - Tập xung đột (conflictPitchIds) luôn được sắp xếp tăng dần để chống Deadlock khi FOR UPDATE.
 * - Có RAM cache nhẹ cho Socket.io đọc tức thì không cần query DB mỗi lần hold_slot.
 */

const pool = require('../config/db');

let cachedChildrenByParent = new Map();
let cachedParentsByChild = new Map();

function buildLinkMaps(rows) {
  const childrenByParent = new Map();
  const parentsByChild = new Map();

  for (const r of rows) {
    const parentId = Number(r.parent_pitch_id);
    const childId = Number(r.child_pitch_id);
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
    childrenByParent.get(parentId).push(childId);

    if (!parentsByChild.has(childId)) parentsByChild.set(childId, []);
    parentsByChild.get(childId).push(parentId);
  }

  return { childrenByParent, parentsByChild };
}

function getConflictPitchIdsFromMaps(pitchId, childrenByParent, parentsByChild) {
  const id = Number(pitchId);
  const set = new Set([id]);

  const children = childrenByParent.get(id) || [];
  for (const c of children) set.add(Number(c));

  const parents = parentsByChild.get(id) || [];
  for (const p of parents) set.add(Number(p));

  // Luôn sắp xếp tăng dần để đảm bảo thứ tự khóa FOR UPDATE nhất quán, triệt tiêu Deadlock
  return Array.from(set).sort((a, b) => a - b);
}

async function getPitchLinksMap(connection = pool) {
  try {
    const [rows] = await connection.query(
      'SELECT parent_pitch_id, child_pitch_id FROM pitch_links ORDER BY parent_pitch_id ASC, child_pitch_id ASC'
    );
    return buildLinkMaps(rows);
  } catch (err) {
    return { childrenByParent: new Map(), parentsByChild: new Map() };
  }
}

async function refreshPitchLinksCache() {
  const { childrenByParent, parentsByChild } = await getPitchLinksMap(pool);
  cachedChildrenByParent = childrenByParent;
  cachedParentsByChild = parentsByChild;
  return { childrenByParent, parentsByChild };
}

async function getConflictPitchIds(pitchId, connection = pool) {
  const { childrenByParent, parentsByChild } = await getPitchLinksMap(connection);
  return getConflictPitchIdsFromMaps(pitchId, childrenByParent, parentsByChild);
}

async function getChildPitchIds(pitchId, connection = pool) {
  const { childrenByParent } = await getPitchLinksMap(connection);
  return childrenByParent.get(Number(pitchId)) || [];
}

function getCachedConflictPitchIds(pitchId) {
  return getConflictPitchIdsFromMaps(pitchId, cachedChildrenByParent, cachedParentsByChild);
}

module.exports = {
  getPitchLinksMap,
  getConflictPitchIdsFromMaps,
  getConflictPitchIds,
  getChildPitchIds,
  refreshPitchLinksCache,
  getCachedConflictPitchIds
};
