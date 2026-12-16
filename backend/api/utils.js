const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Parses a positive integer (> 0) from a string or number; returns null if invalid.
 */
function parsePositiveInt(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const num = Number(value.trim());
    return Number.isSafeInteger(num) && num > 0 ? num : null;
  }
  return null;
}

/**
 * Validates latitude and longitude values.
 */
function isValidLatLng(lat, lng) {
  const latNum = Number(lat);
  const lngNum = Number(lng);
  return (
    lat !== null &&
    lng !== null &&
    lat !== '' &&
    lng !== '' &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180
  );
}

/**
 * Builds a parameterized SET clause from an object of column -> value pairs.
 * Values wrapped in `{ raw: 'UUID_TO_BIN(?)', param: val }` use the raw SQL expression.
 */
function buildUpdateSet(fields) {
  const clauses = [];
  const params = [];

  for (const [col, val] of Object.entries(fields)) {
    if (val && typeof val === 'object' && 'raw' in val) {
      clauses.push(`${col} = ${val.raw}`);
      if ('param' in val) {
        params.push(val.param);
      }
    } else {
      clauses.push(`${col} = ?`);
      params.push(val);
    }
  }

  return {
    sql: clauses.join(', '),
    params,
  };
}

/**
 * Maps common MySQL constraint/validation errors to HTTP responses.
 */
function handleDbError(res, err, fallbackMessage) {
  const code = err?.code;
  if (code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Duplicate entry. Resource already exists.' });
  }
  if (code === 'ER_NO_REFERENCED_ROW_2' || code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ error: 'Invalid foreign key reference.' });
  }
  if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ error: 'Cannot delete resource because it is referenced by other records.' });
  }
  if (
    code === 'ER_DATA_TOO_LONG' ||
    code === 'ER_TRUNCATED_WRONG_VALUE' ||
    code === 'ER_BAD_NULL_ERROR'
  ) {
    return res.status(400).json({ error: 'Invalid or missing field value.' });
  }

  return res.status(500).json({ error: fallbackMessage });
}

module.exports = {
  isValidUuid,
  parsePositiveInt,
  isValidLatLng,
  buildUpdateSet,
  handleDbError,
};
