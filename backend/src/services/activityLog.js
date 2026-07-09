const { ActivityLog } = require('../entities/models');

async function logActivity(userId, action, entityType, entityId, details) {
  try {
    await ActivityLog.create({ userId, action, entityType, entityId, details });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

module.exports = { logActivity };
