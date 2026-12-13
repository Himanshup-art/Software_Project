const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createAuditLog = async (userId, action, entity, entityId, details, ipAddress) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entity,
        entityId: entityId ? String(entityId) : null,
        details: details || null,
        ipAddress: ipAddress || null,
      },
    });
  } catch (err) {
    console.error('Failed to create audit log:', err.message);
  }
};

module.exports = { createAuditLog };
