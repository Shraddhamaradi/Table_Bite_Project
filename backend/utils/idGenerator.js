const Admin = require('../models/Admin');

/**
 * Automatically generates a unique Business ID for Admin registration.
 * Finds the latest admin Business ID matching 'TB<number>', increments the number safely,
 * and returns the new ID (starting with TB1001 if none exist).
 *
 * @returns {Promise<string>} Next unique Business ID (e.g. TB1001, TB1002, etc.)
 */
async function generateBusinessId() {
  try {
    // Find all Admin documents with a Business ID in the 'TBxxxx' format
    const admins = await Admin.find({
      businessId: { $regex: /^TB\d+$/ }
    }).select('businessId').lean();

    if (!admins || admins.length === 0) {
      return 'TB1001';
    }

    let maxNum = 1000; // Base starting sequence is TB1001
    for (const admin of admins) {
      if (admin.businessId) {
        const match = admin.businessId.match(/^TB(\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      }
    }

    const nextId = `TB${maxNum + 1}`;
    console.log(`Backend: Generated next Business ID: ${nextId}`);
    return nextId;
  } catch (error) {
    console.error('Backend: Error in generateBusinessId utility:', error);
    throw new Error('Failed to generate a unique Business ID. ' + error.message);
  }
}

module.exports = {
  generateBusinessId
};
